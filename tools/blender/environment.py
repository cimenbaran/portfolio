"""Downsample the published panorama for real-time image-based lighting."""

import sys

import bpy


def main():
    source, destination = sys.argv[sys.argv.index("--") + 1 :]
    image = bpy.data.images.load(source)
    image.scale(512, 256)
    image.filepath_raw = destination
    image.file_format = "HDR"
    image.save()


if __name__ == "__main__":
    main()
