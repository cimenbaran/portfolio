import { ZONES, zoneById } from './data.js';

const panel     = document.getElementById('panel');
const title     = document.getElementById('panel-title');
const subtitle  = document.getElementById('panel-subtitle');
const body      = document.getElementById('panel-body');
const dot       = document.getElementById('panel-dot');
const closeBtn  = document.getElementById('panel-close');
const navBtns   = document.querySelectorAll('#zone-nav button');
const hoverLabel = document.getElementById('hover-label');

let currentZone = null;

closeBtn.addEventListener('click', closePanel);

export function openPanel(zoneId) {
  const zone = zoneById(zoneId);
  if (!zone) return;
  currentZone = zoneId;

  title.textContent   = zone.title;
  subtitle.textContent = zone.subtitle;
  dot.style.background = zone.color;
  body.innerHTML = buildContent(zone.content);

  panel.classList.remove('panel--hidden');
  navBtns.forEach(b => b.classList.toggle('active', b.dataset.zone === zoneId));
}

export function closePanel() {
  panel.classList.add('panel--hidden');
  currentZone = null;
  navBtns.forEach(b => b.classList.remove('active'));
}

export function showHoverLabel(text, screenX, screenY) {
  hoverLabel.textContent = text;
  hoverLabel.style.left = screenX + 'px';
  hoverLabel.style.top  = screenY + 'px';
  hoverLabel.style.display = 'block';
}

export function hideHoverLabel() {
  hoverLabel.style.display = 'none';
}

function buildContent(content) {
  if (content.type === 'hub') return buildHub(content);
  if (content.type === 'experience') return buildExperience(content);
  if (content.type === 'education') return buildEducation(content);
  return '';
}

function buildHub({ skills, contact }) {
  return `
    <p class="section-label">Skills</p>
    <div class="skills-wrap">
      ${skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
    </div>
    <p class="section-label" style="margin-top:1.2rem">Contact</p>
    <div class="contact-row">📧 <a href="mailto:${contact.email}">${contact.email}</a></div>
    <div class="contact-row">🐙 <a href="https://${contact.github}" target="_blank">${contact.github}</a></div>
    <div class="contact-row">📱 ${contact.phone}</div>
  `;
}

function buildExperience({ companies }) {
  return companies.map(c => `
    <div class="company-card">
      <div class="company-name">${c.name}</div>
      <div class="company-role">${c.role}</div>
      <div class="company-period">${c.period}</div>
      <ul class="company-bullets">
        ${c.bullets.map(b => `<li>${b}</li>`).join('')}
      </ul>
      ${c.projects.length ? `
        <div class="project-grid">
          ${c.projects.map(p => buildProjectThumb(p)).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function buildProjectThumb(p) {
  const isIcon = !!p.icon;
  const cls = isIcon ? 'project-thumb project-thumb--icon' : 'project-thumb';
  const style = isIcon ? ` style="background:${p.bgColor}"` : '';
  const tag = p.link
    ? `<a class="${cls}"${style} href="${p.link}" target="_blank" rel="noopener">`
    : `<div class="${cls}"${style}>`;
  const close = p.link ? `</a>` : `</div>`;
  const imgSrc = isIcon ? p.icon : p.image;
  return `${tag}
    <img src="${imgSrc}" alt="${p.name}">
    <div class="project-thumb-label">${p.name}</div>
  ${close}`;
}

function buildEducation({ institutions }) {
  return institutions.map(i => `
    <div class="company-card">
      <div class="company-name">${i.name}</div>
      <div class="company-role">${i.degree}</div>
      <div class="company-period">${i.period}</div>
      <ul class="company-bullets">
        ${i.bullets.map(b => `<li>${b}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}
