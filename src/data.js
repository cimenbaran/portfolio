const base = import.meta.env.BASE_URL;

export const ZONES = [
  {
    id: 'hub',
    label: 'About',
    position: { x: 0, z: 0 },
    color: '#F2D399',
    hex: 0xF2D399,
    accentHex: 0xD4943A,
    title: 'Baran Çimen',
    subtitle: 'Software Engineer · Computer Graphics · Game Dev',
    content: {
      type: 'hub',
      skills: ['C++', 'C#', 'Python', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'NoSQL', '.NET', 'Node.js', 'CUDA', 'Unity', 'Unreal Engine', 'Three.js', 'WebGL', 'AR/VR'],
      contact: {
        email: 'cimenbaran@gmail.com',
        github: 'github.com/cimenbaran',
        phone: '+44 7776 224336'
      }
    }
  },
  {
    id: 'gameStudio',
    label: 'Game Dev',
    position: { x: -14, z: -14 },
    color: '#E8734A',
    hex: 0xE8734A,
    accentHex: 0xC45A2E,
    title: 'Game Development',
    subtitle: 'Unity · Unreal Engine · WebGL',
    content: {
      type: 'experience',
      companies: [
        {
          name: 'Eminence Games',
          role: 'Software Engineer & Game Developer',
          period: 'Sep 2025 – Current (Freelance)',
          bullets: [
            'Created PicGuess — an AI-powered Pictionary-style game for iOS and Android.',
            'Developed and published Islamic Word, a mobile word puzzle game, on iOS and Android.',
            'Architected and implemented backend and analytics systems for mobile games.',
          ],
          projects: [
            {
              name: 'PicGuess — App Store',
              icon: `${base}images/icon-appstore.svg`,
              bgColor: '#0D96F6',
              link: 'https://apps.apple.com/us/app/picguess-guess-the-image/id6740502378'
            },
            {
              name: 'PicGuess — Google Play',
              icon: `${base}images/icon-googleplay.svg`,
              bgColor: '#01875F',
              link: 'https://play.google.com/store/apps/details?id=com.eminencegames.picguess&pli=1'
            },
            {
              name: 'Islamic Word — Google Play',
              icon: `${base}images/islamic-word-icon.svg`,
              bgColor: '#01875F',
              link: 'https://eminence.games/#games'
            },
            {
              name: 'Teknosa Virtual Universe',
              icon: `${base}images/teknosa-icon-filled-256.png`,
              bgColor: '#FF6600',
              link: null
            }
          ]
        },
        {
          name: 'Digivega',
          role: 'Unity & Unreal Developer',
          period: 'Sep 2023 – Jun 2024',
          bullets: [
            'Developed Teknosa Virtual Universe — a WebGL-based virtual retail experience',
            'Led CEO Tycoon, published on Steam, iOS, and Google Play',
            'Designed analytics SDKs used across internal projects',
            'Built AR/VR prototypes optimised for Oculus Quest 2 and mobile'
          ],
          projects: [
            {
              name: 'CEO Tycoon — App Store',
              icon: `${base}images/icon-appstore.svg`,
              bgColor: '#0D96F6',
              link: 'https://apps.apple.com/it/app/ceo-tycoon-my-game-studio/id6479244953'
            },
            {
              name: 'CEO Tycoon — Google Play',
              icon: `${base}images/icon-googleplay.svg`,
              bgColor: '#01875F',
              link: 'https://play.google.com/store/apps/details?id=com.digivega.ceotycoon0mygamestudio'
            },
            {
              name: 'CEO Tycoon — Steam',
              icon: `${base}images/icon-steam.svg`,
              bgColor: '#1b2838',
              link: 'https://store.steampowered.com/app/2945420/CEO_Tycoon_My_Game_Studio/'
            },
            {
              name: 'Teknosa Virtual Universe',
              icon: `${base}images/teknosa-icon-filled-256.png`,
              bgColor: '#FF6600',
              link: null
            }
          ]
        },
        {
          name: 'Frostline Games',
          role: 'Unreal Engine Developer',
          period: 'Dec 2022 – May 2023',
          bullets: [
            'Developed C++ gameplay systems and networking for a competitive MOBA',
            'Created matchmaking backend (.NET + WebSockets) scaling to 1M concurrent players under 300MB RAM',
            'Optimised GAS modules and shader pipelines for improved frame stability'
          ],
          projects: []
        }
      ]
    }
  },
  {
    id: 'startup',
    label: 'Startup',
    position: { x: 14, z: -14 },
    color: '#F0C94A',
    hex: 0xF0C94A,
    accentHex: 0xC8A030,
    title: 'ClearFrame',
    subtitle: 'Co-Founder & Software Engineer · Aug 2024 – Aug 2025',
    content: {
      type: 'experience',
      companies: [
        {
          name: 'ClearFrame',
          role: 'Co-Founder & Software Engineer',
          period: 'Aug 2024 – Aug 2025',
          bullets: [
            'Co-founded ClearFrame — 3D virtual tour software for real-estate and architecture firms',
            'Architected scalable backend and rendering pipelines for AR/VR deployment across platforms',
            'Led technical roadmap, partner integrations, and client onboarding',
            'Delivered B2B SaaS prototypes showcased to clients in retail and architecture'
          ],
          projects: []
        }
      ]
    }
  },
  {
    id: 'enterprise',
    label: 'Enterprise',
    position: { x: -14, z: 14 },
    color: '#A07CC5',
    hex: 0xA07CC5,
    accentHex: 0x7A5CA0,
    title: 'Enterprise',
    subtitle: 'Full-Stack · Backend · Microservices',
    content: {
      type: 'experience',
      companies: [
        {
          name: 'Trendyol',
          role: 'Associate Software Developer',
          period: 'Jun 2022 – Sep 2022',
          bullets: [
            'Developed and maintained 50+ services using Angular, .NET, Go, and SQL',
            'Published internal web tools improving team operational efficiency'
          ],
          projects: []
        },
        {
          name: 'KocFinans',
          role: 'Software Engineer (Part-Time)',
          period: 'Feb 2021 – Sep 2021',
          bullets: [
            'Built 10+ microservices in a multi-service architecture',
            'Maintained 100+ production systems',
            'Contributed to digital transformation and system integrations across departments'
          ],
          projects: []
        }
      ]
    }
  },
  {
    id: 'academia',
    label: 'Academia',
    position: { x: 14, z: 14 },
    color: '#7BC9A0',
    hex: 0x7BC9A0,
    accentHex: 0x52A87A,
    title: 'Education',
    subtitle: 'Computer Graphics · Vision · Machine Learning',
    content: {
      type: 'education',
      institutions: [
        {
          name: 'University College London (UCL)',
          degree: 'MSc · Computer Graphics, Vision and Imaging',
          period: '2025 – 2026',
          bullets: [
            'Modules: Computer Graphics, Machine Vision, Image Processing',
            'Focus: CUDA, ML, AR/VR Systems, Vision-based Rendering'
          ]
        },
        {
          name: 'Sabancı University',
          degree: 'BSc · Computer Science & Engineering',
          period: '2018 – 2022',
          bullets: [
            'CGPA: 3.54 / 4.00 — Top 5% · Dean\'s High Honour List (2018–2020)',
            'Key Modules: Computer Graphics, ML, Distributed Systems, Networks',
            'GRE Quantitative: 170/170 · IELTS Academic: 8.0/9.0'
          ]
        }
      ]
    }
  }
];

export function zoneById(id) {
  return ZONES.find(z => z.id === id);
}
