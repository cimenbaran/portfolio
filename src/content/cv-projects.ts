import type { MuseumExhibit } from './schema';

export const cvProjects = {
  'full-duplex-mac': {
    title: 'Full-Duplex MAC Protocol Implementation',
    status:
      'Undergraduate research and graduation project · Sep 2021 – Sep 2022',
    summary:
      'An embedded C implementation of a proposed full-duplex Wi-Fi protocol.',
    description:
      'As an undergraduate research assistant at Sabancı University, Baran modified IEEE 802.11 source code to implement a proposed medium access control (MAC) protocol under the supervision of Özgür Gürbüz.',
    tags: ['Embedded C', 'IEEE 802.11', 'Wi-Fi', 'WARP v3', 'Networking'],
    sections: [
      {
        title: 'Channel access',
        body: 'The implementation used the proposed Synchronized Contention Window Protocol to study how coordinating access to the wireless channel could improve throughput.',
      },
      {
        title: 'Test setup',
        body: 'Baran built a video conferencing web application as a test workload and ran experiments on WARP v3 boards in both half-duplex and full-duplex modes.',
      },
    ],
    related: ['education'],
  },
  'opengl-fps': {
    title: 'OpenGL FPS Game',
    status: 'Computer Graphics term project · Sep 2021 – Feb 2022',
    summary: 'A first-person shooter demo showcasing C++ and OpenGL features.',
    description:
      'Baran developed a playable demo for his Computer Graphics course using Rony Hanna’s Titan Voyager engine as a starting point.',
    tags: ['OpenGL', 'C++', 'Procedural Generation', 'Physics', 'Shaders'],
    sections: [
      {
        title: 'Rendering and simulation',
        body: 'The engine included custom shaders, procedural generation, physics, and cloth simulation.',
      },
    ],
    links: [
      {
        label: 'View the project code',
        href: 'https://github.com/cimenbaran/OpenGL-FPS-Game',
      },
      {
        label: 'Titan Voyager engine',
        href: 'https://github.com/EtherealPtr/Titan-Voyager-Custom-Game-Engine',
      },
    ],
    related: ['procedural-mesh-generation'],
  },
  'netflix-data-analysis': {
    title: 'Netflix Data Analysis',
    status: 'Data Science term project · Nov 2020 – Jan 2021',
    summary:
      'A machine learning project predicting IMDb ratings from director and cast pairings.',
    description:
      'Baran cleaned and preprocessed a multivariate dataset and built a scraper to collect IMDb data for the analysis.',
    tags: [
      'Python',
      'Pandas',
      'NumPy',
      'SciPy',
      'Matplotlib',
      'Decision Tree',
      'Random Forest',
    ],
    sections: [
      {
        title: 'Predictive models',
        body: 'The project implemented decision-tree and random-forest models to estimate scores using director–actor pairings.',
      },
    ],
    links: [
      {
        label: 'View the notebooks and reports',
        href: 'https://github.com/cimenbaran/Netflix-Data-Analysis',
      },
    ],
  },
  'cloud-file-storage': {
    title: 'Cloud File Storage Server and Client',
    status: 'Computer Networks term project · Oct 2020 – Jan 2021',
    summary:
      'A C# file storage system that supports several simultaneous clients.',
    description:
      'Baran implemented the client and server in .NET, with Windows Forms interfaces for both sides.',
    tags: ['C#', '.NET', 'Windows Forms', 'Networking', 'Client–Server'],
    sections: [
      {
        title: 'Application protocol',
        body: 'A custom application header identified the data exchanged between the client and server for uploads, downloads, directory listings, and changes to file visibility.',
      },
    ],
    links: [
      {
        label: 'View the client and server code',
        href: 'https://github.com/cimenbaran/Cloud-File-Storage-and-Publishing',
      },
    ],
    related: ['full-duplex-mac'],
  },
  'procedural-mesh-generation': {
    title: 'Procedural Mesh Generation',
    status: 'Independent project · May 2020 – Jul 2020',
    summary:
      'A Unity terrain generator with configurable biomes and weather at runtime.',
    description:
      'Baran wrote C# scripts that used Perlin noise to produce height and noise maps for terrain generation.',
    tags: ['Unity', 'C#', 'Perlin Noise', 'Procedural Generation', 'Terrain'],
    sections: [
      {
        title: 'Runtime controls',
        body: 'The scripts exposed settings for changing the generated terrain, biomes, and weather while the application was running.',
      },
    ],
    links: [
      {
        label: 'Watch the terrain demo',
        href: 'https://drive.google.com/file/d/1OIY9VDat45_uPgKiXAGYlfJEHjiW9GSp/view?usp=sharing',
      },
    ],
    related: ['opengl-fps'],
  },
} satisfies Record<string, MuseumExhibit>;
