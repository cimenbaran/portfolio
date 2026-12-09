import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import { createMuseumContact } from '../src/content/contact';
import { staticMuseumIndex } from '../src/content/static-index';

const deploymentBase = '/portfolio/';

describe('CV availability', () => {
  it('provides the downloadable CV at the project deployment base', () => {
    const contact = createMuseumContact(true, deploymentBase);
    const cv = {
      label: 'Download CV',
      href: '/portfolio/cv/baran-cimen.pdf',
      download: true,
    };

    expect(contact.links[0]).toEqual(cv);
    expect(contact.aboutCopy).toContain('Download the CV');
  });

  it('renders contact links in the static shell for both availability states', async () => {
    const template = '<main><!-- MUSEUM_EXHIBITIONS --></main>';
    for (const available of [false, true]) {
      const server = await createServer({
        configFile: false,
        base: deploymentBase,
        plugins: [staticMuseumIndex(available)],
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
      });

      try {
        const html = await server.transformIndexHtml(deploymentBase, template);
        if (available) {
          expect(html).toContain(
            '<a href="/portfolio/cv/baran-cimen.pdf" download>Download CV</a>',
          );
          expect(html).not.toContain('Request CV');
        } else {
          expect(html).toContain(
            '<a href="mailto:cimenbaran@gmail.com?subject=CV%20request">Request CV</a>',
          );
          expect(html).not.toContain('baran-cimen.pdf');
        }
      } finally {
        await server.close();
      }
    }
  });
});
