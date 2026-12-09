import { assetUrl } from '../runtime/assets';
import { careerExhibits } from './career-exhibits';
import { createMuseumContact } from './contact';
import { cvProjects } from './cv-projects';
import { careerExhibitIds } from './experience';
import type { MuseumExhibit } from './schema';

export const museumLocations = {
  plaza: {
    kind: 'plaza',
    path: '',
    name: 'Entrance Plaza',
    description: 'Museum forecourt and reflecting pool.',
    action: 'Visit the plaza',
    parent: null,
  },
  gallery: {
    kind: 'district',
    path: '#/district/central',
    name: 'Central Gallery',
    description:
      'The museum’s central hall and an exhibit on its architecture.',
    action: 'Enter the gallery',
    parent: 'plaza',
  },
  ai: {
    kind: 'district',
    path: '#/district/ai',
    name: 'AI & Machine Learning Lab',
    description: 'Image restoration, medical imaging, and data analysis.',
    action: 'Visit the AI Lab',
    parent: 'plaza',
  },
  graphics: {
    kind: 'district',
    path: '#/district/graphics',
    name: 'Graphics & Game Development Studio',
    description: 'Game engines, procedural worlds, and scene reconstruction.',
    action: 'Visit the Graphics Studio',
    parent: 'plaza',
  },
  software: {
    kind: 'district',
    path: '#/district/software',
    name: 'Software & Systems Engineering Center',
    description:
      'Work in full-stack engineering, games, and startups, plus networked systems projects.',
    action: 'Visit Software & Systems',
    parent: 'plaza',
  },
  product: {
    kind: 'district',
    path: '#/district/product',
    name: 'Entrepreneurship & Innovation Hub',
    description: 'Virtual tours and product development.',
    action: 'Visit the Innovation Hub',
    parent: 'plaza',
  },
  research: {
    kind: 'district',
    path: '#/district/research',
    name: 'University & Research Center',
    description: 'Academic research in interaction, vision, and networking.',
    action: 'Visit the Research Center',
    parent: 'plaza',
  },
  exhibit: {
    kind: 'project',
    path: '#/project/making-of-the-museum',
    name: 'The Making of the Museum',
    description:
      'How the museum was built as a real-time architectural environment.',
    action: 'View the exhibit',
    parent: 'gallery',
  },
  about: {
    kind: 'project',
    path: '#/project/about',
    name: 'About Baran Çimen',
    description: 'Background, education, CV access, and contact.',
    action: 'View the exhibit',
    parent: 'gallery',
  },
  'image-deblurring': {
    kind: 'project',
    path: '#/project/image-deblurring',
    name: 'Image Deblurring',
    description: 'Restoring structure and detail in blurred images.',
    action: 'View the exhibit',
    parent: 'ai',
  },
  'ct-segmentation': {
    kind: 'project',
    path: '#/project/ct-segmentation',
    name: 'CT Segmentation',
    description:
      'A computer-vision project on segmentation in medical imaging.',
    action: 'View the exhibit',
    parent: 'ai',
  },
  'netflix-data-analysis': {
    kind: 'project',
    path: '#/project/netflix-data-analysis',
    name: 'Netflix Data Analysis',
    description: 'Using film data and machine learning to predict IMDb scores.',
    action: 'View the exhibit',
    parent: 'ai',
  },
  teknosa: {
    kind: 'project',
    path: '#/project/teknosa',
    name: 'Teknosa Virtual World',
    description: 'A browser-based 3D experience built with Unity WebGL.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  'ceo-tycoon': {
    kind: 'project',
    path: '#/project/ceo-tycoon',
    name: 'CEO Tycoon',
    description: 'A cross-platform business simulation game.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  frostline: {
    kind: 'project',
    path: '#/project/frostline',
    name: 'Frostline',
    description: 'A networked multiplayer project in Unreal Engine.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  'gaussian-splatting': {
    kind: 'project',
    path: '#/project/gaussian-splatting',
    name: 'Gaussian Splatting',
    description: 'Reconstructing and rendering 3D scenes from photographs.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  'opengl-fps': {
    kind: 'project',
    path: '#/project/opengl-fps',
    name: 'OpenGL FPS Game',
    description: 'A first-person demo with C++, OpenGL, and cloth simulation.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  'procedural-mesh-generation': {
    kind: 'project',
    path: '#/project/procedural-mesh-generation',
    name: 'Procedural Mesh Generation',
    description: 'Runtime terrain, biomes, and weather in Unity.',
    action: 'View the exhibit',
    parent: 'graphics',
  },
  'full-stack-development': {
    kind: 'project',
    path: '#/project/full-stack-development',
    name: 'Full-Stack Development',
    description: 'Software engineering at KocFinans and Trendyol.',
    action: 'View the exhibit',
    parent: 'software',
  },
  gaming: {
    kind: 'project',
    path: '#/project/gaming',
    name: 'Gaming',
    description:
      'Game development at Magnolia Games, Frostline Games, and Digivega.',
    action: 'View the exhibit',
    parent: 'software',
  },
  startup: {
    kind: 'project',
    path: '#/project/startup',
    name: 'Startup',
    description:
      'Co-founding ClearFrame and building its virtual tour software.',
    action: 'View the exhibit',
    parent: 'software',
  },
  'cloud-file-storage': {
    kind: 'project',
    path: '#/project/cloud-file-storage',
    name: 'Cloud File Storage Server and Client',
    description:
      'A C# file-sharing system with a purpose-built network protocol.',
    action: 'View the exhibit',
    parent: 'software',
  },
  clearframe: {
    kind: 'project',
    path: '#/project/clearframe',
    name: 'ClearFrame',
    description: '3D virtual tour engineering and product development.',
    action: 'View the exhibit',
    parent: 'product',
  },
  dotspot: {
    kind: 'project',
    path: '#/project/dotspot',
    name: 'DotSpot',
    description: 'An unlaunched live-commerce marketplace prototype.',
    action: 'View the exhibit',
    parent: 'product',
  },
  'gaze-eeg': {
    kind: 'project',
    path: '#/project/gaze-eeg',
    name: 'Gaze + EEG',
    description:
      'Combining gaze selection and EEG confirmation in virtual reality.',
    action: 'View the exhibit',
    parent: 'research',
  },
  'full-duplex-mac': {
    kind: 'project',
    path: '#/project/full-duplex-mac',
    name: 'Full-Duplex MAC Protocol Implementation',
    description:
      'Implementing and testing a full-duplex Wi-Fi protocol on WARP boards.',
    action: 'View the exhibit',
    parent: 'research',
  },
  education: {
    kind: 'project',
    path: '#/project/education',
    name: 'Education',
    description:
      'Postgraduate study at UCL and undergraduate study at Sabancı University.',
    action: 'View the exhibit',
    parent: 'research',
  },
} as const;

export type MuseumLocation = keyof typeof museumLocations;
type LocationKind = (typeof museumLocations)[MuseumLocation]['kind'];
type LocationsOfKind<Kind extends LocationKind> = {
  [Id in MuseumLocation]: (typeof museumLocations)[Id]['kind'] extends Kind
    ? Id
    : never;
}[MuseumLocation];

export type DistrictId = LocationsOfKind<'district'>;
export type ProjectId = LocationsOfKind<'project'>;

export function isDistrict(location: MuseumLocation): location is DistrictId {
  return museumLocations[location].kind === 'district';
}

export function isProject(location: MuseumLocation): location is ProjectId {
  return museumLocations[location].kind === 'project';
}

export const districtIds = (
  Object.keys(museumLocations) as MuseumLocation[]
).filter(isDistrict);

export const projectIds = (
  Object.keys(museumLocations) as MuseumLocation[]
).filter(isProject);

export const districtProjects: Record<DistrictId, readonly ProjectId[]> = {
  gallery: ['exhibit', 'about'],
  ai: ['image-deblurring', 'ct-segmentation', 'netflix-data-analysis'],
  graphics: [
    'teknosa',
    'ceo-tycoon',
    'frostline',
    'gaussian-splatting',
    'opengl-fps',
    'procedural-mesh-generation',
  ],
  software: [
    ...careerExhibitIds,
    'frostline',
    'cloud-file-storage',
    'full-duplex-mac',
  ],
  product: ['clearframe', 'dotspot'],
  research: ['gaze-eeg', 'full-duplex-mac', 'education'],
};

declare const __MUSEUM_HAS_APPROVED_CV__: boolean | undefined;

const contact = createMuseumContact(
  typeof __MUSEUM_HAS_APPROVED_CV__ !== 'undefined' &&
    __MUSEUM_HAS_APPROVED_CV__,
  import.meta.env?.BASE_URL,
);

export const contactLinks = contact.links;

function installationStill(
  project: Exclude<ProjectId, 'exhibit' | 'ceo-tycoon'>,
  alt: string,
) {
  return {
    src: assetUrl(`exhibits/${project}-installation.jpg`),
    alt,
    caption:
      'Interpretive installation in The Engineering Museum, captured in the real-time gallery.',
  };
}

export const exhibit: MuseumExhibit = {
  title: museumLocations.exhibit.name,
  tags: [
    'Blender',
    'Python',
    'glTF',
    'Three.js',
    'React Three Fiber',
    'GLSL',
    'WebGL',
    'Accessibility',
  ],
  summary:
    'An architectural environment built as a real-time rendering project.',
  description:
    'The Central Gallery is the first working section of The Engineering Museum. Its centerpiece is an exploded maquette that exposes the same layers used to build the environment visitors are standing in.',
  sections: [
    {
      title: 'Architecture',
      body: 'Python scripts in Blender generate the pavilion shell, facade, landscape, and gallery as editable geometry. The web scene streams the exterior and interior as separate glTF assets so the entrance plaza can draw while the hall loads.',
    },
    {
      title: 'Rendering',
      body: 'Physically based materials pick up sky reflections and warm light from the pavilion. The basin uses an animated surface with angle-dependent reflections. The renderer adjusts pixel density when sustained frame times rise.',
    },
    {
      title: 'Interaction',
      body: 'A camera director hands off between authored shots and visitor control. The Search panel and exhibit information are semantic HTML, so they remain available with keyboard navigation, reduced motion, or a failed WebGL context.',
    },
  ],
  related: ['teknosa', 'gaussian-splatting'],
  media: {
    src: assetUrl('exhibit-poster.jpg'),
    alt: 'Exploded architectural maquette on a graphite display plinth inside the Central Gallery',
    caption:
      'Central Gallery exhibit, rendered in Blender from the generated scene.',
  },
};

export const projectContent: Record<ProjectId, MuseumExhibit> = {
  ...careerExhibits,
  ...cvProjects,
  exhibit,
  about: {
    title: museumLocations.about.name,
    media: installationStill(
      'about',
      'Baran Çimen’s illuminated profile sign inside the Central Gallery',
    ),
    summary:
      'Software engineer in London working across graphics, games, and interactive systems.',
    description:
      'Baran Çimen’s work includes Unity and Unreal projects, backend engineering, and research in graphics, vision, and interaction. The museum brings those areas together through a live rendering project and a collection of case studies.',
    tags: [
      'London',
      'C++',
      'C#',
      'Python',
      'Unity',
      'Unreal Engine',
      'Three.js',
      'CUDA',
      'Software Engineering',
    ],
    sections: [
      {
        title: 'Technology',
        body: 'The collection covers C++, C#, Python, JavaScript, TypeScript, .NET, Node.js, SQL, CUDA, Unity, Unreal Engine, Three.js, WebGL, and AR/VR.',
      },
      {
        title: 'Experience',
        body: 'Baran co-founded ClearFrame, built interactive experiences at Digivega, and worked on multiplayer systems at Frostline Games. His background also includes enterprise software, mobile game prototypes, and teaching Python and problem solving at Sabancı University.',
      },
      {
        title: 'Get in touch',
        body: contact.aboutCopy,
      },
    ],
    links: contactLinks,
    related: [...careerExhibitIds, 'education', 'exhibit'],
  },
  'image-deblurring': {
    title: museumLocations['image-deblurring'].name,
    media: {
      src: assetUrl('exhibits/image-deblurring-coursework.png'),
      alt: 'Two riders on horseback in a grassy field',
    },
    summary: 'Image restoration research focused on removing blur.',
    description:
      'Deblurring asks a model to recover useful image structure after blur softens edges and fine detail. This project examines the quality of a restored image alongside the cost of the model that produces it.',
    tags: [
      'Computer Vision',
      'Image Restoration',
      'Deep Learning',
      'PSNR',
      'SSIM',
      'MSE',
      'Model Size',
    ],
    sections: [
      {
        title: 'Evaluation results',
        body: 'The coursework evaluation recorded a PSNR of 24.0492, an SSIM of 0.5710, and an MSE of 0.0050.',
      },
      {
        title: 'Evaluation',
        body: 'A paired comparison places a blurred input, the restored output, and its sharp reference side by side. PSNR and mean squared error describe pixel deviation. SSIM gives a complementary measure of structural similarity.',
      },
      {
        title: 'Engineering question',
        body: 'Restoration can look sharp while introducing new artifacts. Comparing edge detail, fine textures, and model size helps explain where a small model is suitable.',
      },
    ],
    diagram: {
      title: 'Evaluating a restored image',
      steps: [
        'Blurred input',
        'Restored output',
        'Compare with the sharp reference',
      ],
      caption: 'Evaluation workflow for paired images.',
    },
    links: [
      {
        label: 'GitHub repository (access required)',
        href: 'https://github.com/UCL-COMP0263-2026/coursework-2-deblurring-challenge-cimenbaran/tree/main',
      },
    ],
    related: ['ct-segmentation', 'netflix-data-analysis', 'education'],
  },
  'ct-segmentation': {
    title: museumLocations['ct-segmentation'].name,
    media: {
      src: assetUrl('exhibits/ct-segmentation-scan-mask.png'),
      alt: 'An axial chest CT slice beside its binary segmentation mask',
    },
    summary: 'Medical image segmentation research on CT scans.',
    description:
      'Segmentation identifies a structure by assigning it a mask across an image or volume. This case study covers the evaluation problem for CT imaging.',
    tags: ['Computer Vision', 'Medical Imaging', 'CT', 'Segmentation', 'Dice'],
    sections: [
      {
        title: 'Evaluation',
        body: 'The Dice coefficient measures overlap between a predicted mask and a reference annotation. Inspecting the masks alongside the aggregate score can reveal boundary errors and errors on small structures.',
      },
      {
        title: 'Research context',
        body: 'Interpretation depends on how the dataset was assembled, how references were annotated, and which scans were held out for testing.',
      },
    ],
    diagram: {
      title: 'Evaluating a segmentation',
      steps: [
        'CT image or volume',
        'Predicted segmentation mask',
        'Compare with the reference mask',
      ],
      caption: 'Evaluation workflow for a predicted mask.',
    },
    related: ['image-deblurring', 'education'],
  },
  teknosa: {
    title: museumLocations.teknosa.name,
    media: {
      src: assetUrl('exhibits/teknosa-virtual-world.jpg'),
      alt: 'Teknosa Sanal Evren poster with two avatars, portal scenes, and VR, web, and mobile labels',
      caption:
        'Teknosa’s Sanal Evren launch artwork, published by Perakende.org.',
    },
    summary:
      'A virtual retail experience that ran in the browser on desktop and mobile.',
    description:
      'Built at Digivega for Teknosa, the Virtual Universe let visitors explore products in a 3D retail environment. Visitors moved through portals from a forest hub and played platform-specific games. Teknosa also deployed the experience on VR headsets and in retail experience zones.',
    tags: [
      'Unity',
      'WebGL',
      'Retail',
      'Graphics Settings',
      'Frontend',
      'Backend',
      'Virtual Reality',
    ],
    sections: [
      {
        title: 'Architecture',
        body: 'The experience used four Unity WebGL builds that the web application switched dynamically. The engineering work connected the frontend, backend, and Unity runtime and accounted for graphics settings on different devices.',
      },
      {
        title: 'The engineering tradeoff',
        body: 'Different graphics profiles let the experience serve a broader range of devices. That also made build selection and the transitions between WebGL experiences part of the product design.',
      },
      {
        title: 'Contribution',
        body: 'Baran developed Teknosa Virtual Universe (Sanal Evren) in Unity and WebGL while working as a Unity & Unreal Engine Developer at Digivega from September 2023 to June 2024.',
      },
    ],
    links: [
      {
        label: 'Watch Teknosa’s launch video',
        href: 'https://www.youtube.com/watch?v=mVKzBCo24YY',
      },
      {
        label: 'Digivega project gallery',
        href: 'https://digivegastudio.com/teknosa-virtual-universe/',
      },
      {
        label: 'Teknosa annual report',
        href: 'https://yatirimci.teknosa.com/Content/Files/teknosaannualreport2024.pdf#page=18',
      },
    ],
    diagram: {
      title: 'Selecting the rendering build',
      steps: [
        'Visitor opens the web experience',
        'Host checks device and graphics profile',
        'Switch to the corresponding Unity WebGL build',
      ],
      caption: 'High-level view of the four-build web architecture.',
    },
    related: ['ceo-tycoon', 'exhibit', 'clearframe'],
  },
  'ceo-tycoon': {
    title: museumLocations['ceo-tycoon'].name,
    summary: 'A business simulation game released for desktop and mobile.',
    description:
      'Players build and manage their own game studio, make production decisions, and ship games. Digivega released the game on Steam, iOS, and Android.',
    tags: [
      'Unity',
      'Game Development',
      'Cloud Saves',
      'Analytics',
      'Steam',
      'iOS',
      'Android',
      'Monetization',
    ],
    sections: [
      {
        title: 'Engineering',
        body: 'The project connected the simulation to platform-specific release requirements, cloud saves, monetization, and analytics.',
      },
      {
        title: 'Contribution',
        body: 'Baran led development of CEO Tycoon during his September 2023 to June 2024 role as a Unity & Unreal Engine Developer at Digivega.',
      },
    ],
    links: [
      {
        label: 'Steam and gameplay trailers',
        href: 'https://store.steampowered.com/app/2945420/CEO_Tycoon_My_Game_Studio/',
      },
      {
        label: 'App Store',
        href: 'https://apps.apple.com/gb/app/ceo-tycoon-my-game-studio/id6479244953',
      },
      {
        label: 'Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.digivega.ceotycoon0mygamestudio',
      },
    ],
    media: {
      src: assetUrl('exhibits/ceo-tycoon-title.jpg'),
      alt: 'CEO Tycoon: My Game Studio title screen credited to Digivega Studio',
      caption: 'Digivega Studio title screen from Baran’s original portfolio.',
    },
    related: ['teknosa', 'frostline'],
  },
  frostline: {
    title: museumLocations.frostline.name,
    media: {
      src: assetUrl('exhibits/frostline-hotda-logo.png'),
      alt: 'Heroes of the Dark Ages logo in gold with moon and sun symbols',
      caption: 'Logo by Frostline Games.',
    },
    summary:
      'Gameplay and networking work on a multiplayer online battle arena (MOBA) in Unreal Engine 5.',
    description:
      'Baran worked with the Unreal Engine team at Frostline Games on gameplay features, multiplayer networking, low-level C++ optimization, and a matchmaking backend.',
    tags: [
      'Unreal Engine 5',
      'C++',
      'Gameplay Ability System',
      'GAS',
      'MOBA',
      'Multiplayer',
      'Networking',
      'Matchmaking',
      '.NET',
      'WebSockets',
    ],
    sections: [
      {
        title: 'Gameplay systems',
        body: 'Baran developed gameplay features and networking in Unreal Engine 5, worked with the Gameplay Ability System (GAS), and optimized low-level C++ code.',
      },
      {
        title: 'Matchmaking',
        body: 'A service built with .NET and WebSockets handled matchmaking outside the Unreal gameplay processes.',
      },
      {
        title: 'Contribution',
        body: 'Baran worked at Frostline Games as an Unreal Engine Developer from December 2022 to May 2023.',
      },
    ],
    links: [
      { label: 'Frostline Games website', href: 'https://frostline.games/en/' },
    ],
    related: ['ceo-tycoon', 'opengl-fps', 'gaming'],
  },
  'gaussian-splatting': {
    title: museumLocations['gaussian-splatting'].name,
    media: installationStill(
      'gaussian-splatting',
      'A bright cloud of dots suspended inside the Gaussian Splatting exhibit arch',
    ),
    summary:
      'A scene reconstruction and rendering study using 3D Gaussian Splatting.',
    description:
      '3D Gaussian Splatting represents a scene as many spatial primitives with shape and appearance. Rendering projects those primitives into the camera view to reconstruct what a new viewpoint would see.',
    tags: [
      '3D Gaussian Splatting',
      'Scene Reconstruction',
      'Novel View Synthesis',
      'Computer Graphics',
      'Rendering',
    ],
    sections: [
      {
        title: 'Representation',
        body: 'The Gaussian representation supports rendering from new viewpoints and makes it possible to inspect how capture coverage affects the finished scene.',
      },
      {
        title: 'Rendering tradeoff',
        body: 'Sparse capture can leave visibly incomplete areas, while excessive detail can cost memory and frame time. Capturing enough useful views and choosing how to represent the scene are central decisions.',
      },
    ],
    diagram: {
      title: 'From capture to rendering',
      steps: [
        'Photographs from multiple viewpoints',
        'Reconstructed Gaussian representation',
        'Render a new camera view',
      ],
      caption: 'Conceptual overview of the reconstruction pipeline.',
    },
    related: ['exhibit', 'teknosa', 'education'],
  },
  clearframe: {
    title: museumLocations.clearframe.name,
    logo: {
      src: assetUrl('exhibits/clearframe-logo.png'),
      alt: 'ClearFrame logo',
    },
    media: installationStill(
      'clearframe',
      'A miniature pavilion beneath a bronze arc in the ClearFrame exhibit',
    ),
    summary: 'A B2B product for interactive 3D virtual tours.',
    description:
      'ClearFrame provided virtual tours for businesses and architecture firms so visitors could explore physical spaces remotely.',
    tags: [
      'Virtual Tours',
      'Real Estate',
      'B2B',
      'SaaS',
      'AR/VR',
      'Product Engineering',
      'Rendering',
    ],
    sections: [
      {
        title: 'Architecture',
        body: 'The project combined a backend with rendering pipelines for 3D tours and AR/VR deployment across platforms.',
      },
      {
        title: 'Contribution',
        body: 'As Co-Founder & Software Engineer from August 2024 to August 2025, Baran set the company’s strategy, led business development and partnerships, and designed and built its software. His work also covered integrations and client onboarding.',
      },
    ],
    links: [
      {
        label: 'Watch Baran’s ClearFrame AR demo',
        href: 'https://www.youtube.com/watch?v=oLT6VWS8Q3E',
      },
      {
        label: 'Watch the ClearFrame teaser',
        href: 'https://www.youtube.com/watch?v=xPD5a7QcihA',
      },
      { label: 'ClearFrame portfolio', href: 'https://clearframe.co/' },
    ],
    related: ['teknosa', 'dotspot', 'startup'],
  },
  dotspot: {
    title: museumLocations.dotspot.name,
    media: {
      src: assetUrl('exhibits/dotspot-logo.png'),
      alt: 'The DotSpot wordmark in orange with a red map pin',
    },
    summary: 'A marketplace concept for shopping during live broadcasts.',
    description:
      'DotSpot explored how a shopper could discover a live broadcast, watch it, and interact with a marketplace in the same product.',
    status: 'Unlaunched prototype',
    tags: [
      'Flutter',
      'Node.js',
      'Mux',
      'Livestreaming',
      'Marketplace',
      'Microservices',
      'Product Engineering',
    ],
    sections: [
      {
        title: 'Architecture',
        body: 'The prototype connected a Flutter client to a Node.js microservice backend and used Mux for livestream delivery.',
      },
      {
        title: 'Engineering tradeoff',
        body: 'The stream and marketplace have different operational needs. The architecture lets the video provider handle playback while the product services manage commerce and application state.',
      },
    ],
    related: ['clearframe', 'startup', 'full-stack-development'],
  },
  'gaze-eeg': {
    title: museumLocations['gaze-eeg'].name,
    media: {
      src: assetUrl('exhibits/gaze-eeg-demo.gif'),
      still: assetUrl('exhibits/gaze-eeg-demo-still.jpg'),
      alt: 'A person wearing a VR headset faces a monitor showing a blue virtual room',
      caption: 'VR interaction demonstration from the project’s LinkedIn post.',
    },
    summary:
      'A UCL MSc dissertation on hands-free target selection in virtual reality using eye tracking and EEG.',
    description:
      'Baran developed the EEG-VR Gaze Interaction System for his UCL dissertation, “Hybrid Gaze-EEG Interaction for Hands-Free Target Selection in Virtual Reality.” Eye gaze targets the object, and an EEG signal confirms the selection.',
    tags: [
      'Unity',
      'VR',
      'Gaze Interaction',
      'Eye Tracking',
      'EEG',
      'OpenBCI Cyton',
      'BrainFlow',
      'Python',
      'C#',
      'UDP',
      'Meta Quest 3',
    ],
    sections: [
      {
        title: 'MSc dissertation',
        body: 'Baran carried out the research at University College London from June to September 2026 under Anthony Steed. He integrated an OpenBCI Cyton board with a Meta Quest 3 Unity build and time-synchronized eight-channel EEG with the headset’s eye-tracking data.',
      },
      {
        title: 'Signal path',
        body: 'The dissertation’s Python pipeline filtered the EEG, rejected artifacts, and classified short signal windows. It sent confirmation events to Unity in real time.',
      },
      {
        title: 'Evaluation',
        body: 'The study compares gaze-and-EEG selection with dwell-based and controller selection. It measures accuracy, time to select, and the rate of false activations.',
      },
      {
        title: 'Public prototype',
        body: 'In the public code, BrainFlow computes band powers and streams the values to Unity over UDP. A calibrated EEG-derived value held above a threshold confirms selection. The code also includes a replaceable head-gaze provider and a demo for selecting and moving virtual objects.',
      },
      {
        title: 'Testability',
        body: 'A synthetic input mode and keyboard focus simulator let developers exercise the interaction pipeline without EEG hardware.',
      },
    ],
    links: [
      {
        label: 'Open the research code',
        href: 'https://github.com/cimenbaran/VR-EEG-GazeInteraction',
      },
    ],
    diagram: {
      title: 'From sensor to interaction',
      steps: [
        'OpenBCI Cyton samples EEG',
        'Python and BrainFlow process band power',
        'UDP streams the values to Unity',
        'Gaze selects a candidate and EEG confirmation triggers an action',
      ],
      caption: 'Signal path in the public research prototype.',
    },
    related: ['education', 'full-duplex-mac', 'ct-segmentation'],
  },
  education: {
    title: museumLocations.education.name,
    media: {
      src: assetUrl('exhibits/ucl-logo.jpg'),
      alt: 'University College London logo',
    },
    summary:
      'Computer graphics and vision at UCL, and Computer Science and Engineering at Sabancı University.',
    description:
      'Baran studied graphics, machine vision, and image processing at UCL after completing an undergraduate degree in computer science and engineering at Sabancı University.',
    tags: [
      'UCL',
      'University College London',
      'Sabancı University',
      'MSc',
      'BSc',
      'Computer Graphics',
      'Computer Vision',
      'Image Processing',
    ],
    sections: [
      {
        title: 'UCL · MSc Computer Graphics, Vision and Imaging',
        body: 'September 2025 to September 2026. Distinction. Coursework covered computer graphics, machine vision, image processing, machine learning, and Gaussian Splatting. The thesis investigated gaze and EEG input in virtual reality.',
      },
      {
        title: 'Sabancı University · BSc Computer Science & Engineering',
        body: 'September 2018 to September 2022. GPA 3.54/4.00. Baran graduated in the top 5% of the Faculty of Engineering and Natural Sciences and made the Dean’s High Honour List in 2018, 2019, and 2020. Coursework covered computer graphics, machine learning, distributed systems, and computer networks.',
      },
    ],
    links: [
      {
        label: 'UCL degree program',
        href: 'https://www.ucl.ac.uk/study/prospective-students/graduate/courses/computer-graphics-vision-and-imaging-msc',
      },
      {
        label: 'Sabancı degree program',
        href: 'https://ects.sabanciuniv.edu/en/undergraduate/computer-science-and-engineering',
      },
    ],
    related: [
      'gaze-eeg',
      'full-duplex-mac',
      'image-deblurring',
      'gaussian-splatting',
      'about',
    ],
  },
};
