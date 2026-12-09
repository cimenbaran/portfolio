import type { ComponentProps } from 'react';
import type { MuseumLink as Link } from './model';

interface MuseumLinkProps extends Omit<
  ComponentProps<'a'>,
  'download' | 'href' | 'target' | 'rel'
> {
  link: Link;
}

export function MuseumLink({ link, children, ...props }: MuseumLinkProps) {
  const openInTab = !link.download && /^https?:\/\//i.test(link.href);
  return (
    <a
      href={link.href}
      download={link.download || undefined}
      target={openInTab ? '_blank' : undefined}
      rel={openInTab ? 'noopener noreferrer' : undefined}
      {...props}
    >
      {children ?? link.label}
    </a>
  );
}
