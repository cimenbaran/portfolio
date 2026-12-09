"""Render the museum's original score and sound cues with NumPy and FFmpeg.

Run `python3 tools/build-audio.py` from any directory. All timbres, notes and
ambience are synthesized by this script. No recordings or samples are used.
"""

import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np


SAMPLE_RATE = 44_100
OUTPUT = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'audio'


def timebase(seconds):
    return np.arange(round(seconds * SAMPLE_RATE)) / SAMPLE_RATE


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def fade(seconds, duration):
    return np.sin(np.pi / 2 * np.clip(seconds / duration, 0, 1)) ** 2


def pan(position):
    angle = (position + 1) * np.pi / 4
    return np.array([np.cos(angle), np.sin(angle)])


def noise(seconds, lower, upper, seed):
    """Synthesize a band of noise whose waveform joins across the loop."""
    count = round(seconds * SAMPLE_RATE)
    rng = np.random.default_rng(seed)
    bins = np.fft.rfftfreq(count, 1 / SAMPLE_RATE)
    spectrum = np.fft.rfft(rng.standard_normal(count))
    high_pass = bins**2 / (lower**2 + bins**2)
    low_pass = 1 / (1 + (bins / upper) ** 4)
    band = np.fft.irfft(spectrum * high_pass * low_pass, n=count)
    return band / np.std(band)


def glass(midi, seconds, attack=0.08, decay=1.6):
    t = timebase(seconds)
    pitch = frequency(midi)
    ring = np.sin(2 * np.pi * pitch * t) * np.exp(-t / decay)
    for ratio, gain in [(2.001, 0.22), (3.014, 0.09), (4.19, 0.026)]:
        ring += (
            gain * np.sin(2 * np.pi * pitch * ratio * t) * np.exp(-ratio * t / decay)
        )
    return ring * fade(t, attack) * fade(seconds - t, min(0.7, seconds / 3))


def place_loop(track, signal, time):
    """Schedule a note or echo, letting its tail overlap the start of the music."""
    start = round(time * SAMPLE_RATE) % len(track)
    leading = min(len(signal), len(track) - start)
    track[start : start + leading] += signal[:leading]
    track[: len(signal) - leading] += signal[leading:]


def score():
    duration = 60
    t = timebase(duration)
    turn = t * (2 * np.pi / duration)
    mix = np.zeros((len(t), 2))

    # Each voicing blooms across its neighbors above a shared D pedal.
    voicings = [
        (3, [50, 57, 60, 64, 65]),
        (17, [46, 53, 57, 60, 64]),
        (32, [48, 53, 57, 62, 67]),
        (47, [43, 50, 53, 57, 60]),
    ]
    voices = pan(-0.22), pan(0.38), pan(-0.42), pan(0.22), pan(-0.07)
    rng = np.random.default_rng(7019)

    def oscillator(hz, phase):
        # Whole cycles guarantee continuity even with slowly detuned oscillators.
        return np.sin(round(hz * duration) * turn + phase)

    pedal = oscillator(frequency(38), 0)
    pedal += 0.17 * oscillator(frequency(50), 0.6)
    mix += (pedal * (0.195 + 0.023 * np.cos(turn)))[:, None]
    for center, notes in voicings:
        distance = (t - center + duration / 2) % duration - duration / 2
        envelope = 0.5 + 0.5 * np.cos(np.pi * np.clip(distance / 13, -1, 1))
        for index, (midi, position) in enumerate(zip(notes, voices)):
            pitch = frequency(midi)
            phase = rng.uniform(0, 2 * np.pi)
            voice = oscillator(pitch, phase)
            voice += 0.21 * oscillator(pitch * 2.002, phase / 2)
            voice += 0.08 * oscillator(pitch * 3, phase)
            stereo = voice[:, None] * position
            detuned = oscillator(pitch * 1.002, phase + 1.1)
            stereo += 0.28 * detuned[:, None] * position[::-1]
            breath = 0.91 + 0.09 * np.cos(turn * (2 + index % 2) + phase)
            mix += (envelope * breath * (0.15 - 0.018 * index))[:, None] * stereo

    # Sparse glass notes trace the same harmony without establishing a beat.
    phrases = [
        (6.8, 69, -0.44),
        (12.5, 74, 0.24),
        (23.9, 72, -0.16),
        (29.3, 69, 0.37),
        (38.8, 67, -0.38),
        (42.5, 72, 0.18),
        (51.4, 69, 0.4),
        (56.9, 65, -0.25),
    ]
    for at, midi, position in phrases:
        note = glass(midi, 7.2, attack=0.14, decay=1.45)
        place_loop(mix, note[:, None] * pan(position) * 0.055, at)
        for delay, gain in [(0.113, 0.22), (0.227, 0.16), (0.389, 0.09)]:
            echo = note[:, None] * pan(-position) * (gain * 0.055)
            place_loop(mix, echo, at + delay)

    air = noise(duration, 100, 600, 371)[:, None] * pan(-0.75)
    air += noise(duration, 110, 660, 133)[:, None] * pan(0.68)
    mix += air * (0.009 + 0.003 * np.cos(2 * turn + 1.5))[:, None]
    return mix


def select():
    duration = 0.24
    t = timebase(duration)
    response = glass(78, duration, attack=0.006, decay=0.061)
    response += 0.32 * glass(85, duration, attack=0.014, decay=0.086)
    click = noise(duration, 850, 2500, 205) * fade(t, 0.007) * np.exp(-t / 0.022)
    return response + 0.075 * click * fade(duration - t, 0.035)


def travel():
    duration = 1.48
    t = timebase(duration)
    envelope = fade(t, 0.27) * fade(duration - t, 1.01)
    low = noise(duration, 105, 390, 109)
    air = noise(duration, 320, 1900, 171)
    bend = np.sin(2 * np.pi * (86 * t + 14 * t**2))
    return envelope * (0.47 * low + (0.17 + 0.16 * t) * air + 0.17 * bend)


def arrival():
    duration = 1.76
    sample = np.zeros(len(timebase(duration)))
    for at, midi, strength in [(0, 62, 0.8), (0.07, 69, 0.37), (0.145, 76, 0.16)]:
        note = glass(midi, duration - at, attack=0.025 + at / 3, decay=0.39)
        start = round(at * SAMPLE_RATE)
        sample[start:] += strength * note[: len(sample) - start]
    return sample


def fountain():
    duration = 8
    t = timebase(duration)
    turn = 2 * np.pi * t / duration
    flow = 0.8 * noise(duration, 300, 1650, 225)
    spray = 0.22 * noise(duration, 1950, 5500, 22)
    flicker = np.clip(noise(duration, 17, 52, 310) + 0.68, 0, 2.25)
    current = 0.92 + 0.06 * np.cos(turn) + 0.02 * np.sin(3 * turn)
    return (flow + spray * flicker) * current


def level_db(amplitude):
    return 20 * np.log10(max(float(amplitude), 1e-12))


def render(path, samples, bitrate, peak_db, rms_db=None, loop=False):
    # WebKit trims MP3 encoder delay and padding on stereo streams.
    if samples.ndim == 1:
        samples = np.repeat(samples[:, None], 2, axis=1)
    dry_peak = np.max(np.abs(samples))
    gain = 10 ** (peak_db / 20) / dry_peak
    if rms_db is not None:
        gain = min(gain, 10 ** (rms_db / 20) / np.sqrt(np.mean(samples**2)))
    channels = samples.shape[1]
    subprocess.run(
        [
            'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SAMPLE_RATE),
            '-ac', str(channels), '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', bitrate,
            '-write_xing', '1', '-map_metadata', '-1', str(path),
        ],
        input=(samples * gain).astype('<f4').tobytes(),
        check=True,
    )
    pcm = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', 'pipe:1']
    )
    decoded = np.frombuffer(pcm, dtype='<f4').reshape(-1, channels)
    if len(decoded) != len(samples):
        raise ValueError(f'{path.name} gained encoder padding after decoding')

    peak = level_db(np.max(np.abs(decoded)))
    rms = level_db(np.sqrt(np.mean(decoded**2)))
    seam = ''
    if loop:
        jump = float(np.max(np.abs(decoded[-1] - decoded[0])))
        reference = max(
            np.max(np.abs(np.diff(region, axis=0)))
            for region in (decoded[:2048], decoded[-2048:])
        )
        if jump > max(0.003, reference * 2):
            raise ValueError(f'{path.name} has a discontinuity at the loop point')
        seam = f', loop sample step {level_db(jump):.1f} dBFS'
    print(
        f'{path.name}: {len(decoded) / SAMPLE_RATE:.2f} s, {path.stat().st_size:,} bytes, '
        f'peak {peak:.1f} dBFS, RMS {rms:.1f} dBFS{seam}'
    )


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix='.render-', dir=OUTPUT) as temporary:
        staging = Path(temporary)
        render(staging / 'ambient-score.mp3', score(), '96k', -9, rms_db=-22, loop=True)
        render(staging / 'select.mp3', select(), '64k', -11)
        render(staging / 'travel.mp3', travel(), '64k', -11)
        render(staging / 'arrival.mp3', arrival(), '64k', -11)
        render(staging / 'fountain.mp3', fountain(), '64k', -13, rms_db=-29, loop=True)
        for path in staging.iterdir():
            path.replace(OUTPUT / path.name)


if __name__ == '__main__':
    main()
