import { describe, it, expect } from 'vitest';

/**
 * Department Data & SVG Assets Integrity Unit Tests
 * Covers F6 (Interactive 3D Info-Nodes) and F8 (Department Info Modal Dialog)
 * Authoritative source: ORIGINAL_REQUEST.md:19-20, 28 & PROJECT.md § 1. Scene & Coordinates Contract
 */

export interface DepartmentRecord {
  id: string;
  name: string;
  code: string;
  building: string;
  description: string;
  markerPosition: { x: number; y: number; z: number };
  accentColor: string;
  programs: string[];
  svgIllustration: string;
}

export const DEPARTMENTS: Record<string, DepartmentRecord> = {
  'computer-science': {
    id: 'computer-science',
    name: 'Computer Science & Engineering Hall',
    code: 'CSE',
    building: 'North Hall',
    description: 'Pioneering artificial intelligence, autonomous robotics, cybersecurity, and distributed systems. Features state-of-the-art quantum simulation labs and high-performance computing clusters.',
    markerPosition: { x: 0, y: 1.5, z: -46 },
    accentColor: '#3b82f6',
    programs: [
      'B.S. in Computer Science',
      'B.S. in Software Engineering',
      'M.S. in Artificial Intelligence',
      'Ph.D. in Computer Science',
    ],
    svgIllustration: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="100%" height="100%">
      <rect width="400" height="240" fill="#0f172a" rx="12"/>
      <circle cx="200" cy="120" r="60" fill="none" stroke="#3b82f6" stroke-width="3" stroke-dasharray="6,6"/>
      <path d="M160 120 L240 120 M200 80 L200 160" stroke="#60a5fa" stroke-width="3"/>
      <circle cx="200" cy="120" r="14" fill="#60a5fa"/>
      <text x="200" y="210" fill="#93c5fd" font-size="16" font-family="sans-serif" text-anchor="middle">Quantum & Cloud Computing Lab</text>
    </svg>`,
  },
  'arts-humanities': {
    id: 'arts-humanities',
    name: 'Arts & Humanities Pavilion',
    code: 'AHP',
    building: 'East Pavilion',
    description: 'A vibrant center of creative expression, digital media synthesis, classical literature, and architectural history. Houses an open exhibition rotunda and sound design studios.',
    markerPosition: { x: 46, y: 1.5, z: 0 },
    accentColor: '#ec4899',
    programs: [
      'B.A. in Digital Arts & Design',
      'B.A. in Comparative Literature',
      'M.F.A. in Interactive Media',
      'Ph.D. in Cultural Studies',
    ],
    svgIllustration: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="100%" height="100%">
      <rect width="400" height="240" fill="#18181b" rx="12"/>
      <circle cx="170" cy="110" r="45" fill="#f43f5e" opacity="0.8"/>
      <circle cx="230" cy="110" r="45" fill="#a855f7" opacity="0.8"/>
      <circle cx="200" cy="150" r="45" fill="#ec4899" opacity="0.8"/>
      <text x="200" y="215" fill="#f472b6" font-size="16" font-family="sans-serif" text-anchor="middle">Creative Synthesis Studio</text>
    </svg>`,
  },
  'science-innovation': {
    id: 'science-innovation',
    name: 'Science & Innovation Lab',
    code: 'SIL',
    building: 'West Laboratory Complex',
    description: 'Advancing biomedical discovery, nanotechnology, renewable energy systems, and photonics. Features cleanroom facilities and bio-computational modeling suites.',
    markerPosition: { x: -46, y: 1.5, z: 0 },
    accentColor: '#10b981',
    programs: [
      'B.S. in Biotechnology',
      'B.S. in Applied Physics',
      'M.S. in Materials Science',
      'Ph.D. in Nanotechnology',
    ],
    svgIllustration: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="100%" height="100%">
      <rect width="400" height="240" fill="#064e3b" rx="12"/>
      <ellipse cx="200" cy="120" rx="70" ry="25" fill="none" stroke="#34d399" stroke-width="2" transform="rotate(30 200 120)"/>
      <ellipse cx="200" cy="120" rx="70" ry="25" fill="none" stroke="#34d399" stroke-width="2" transform="rotate(-30 200 120)"/>
      <circle cx="200" cy="120" r="16" fill="#10b981"/>
      <text x="200" y="210" fill="#6ee7b7" font-size="16" font-family="sans-serif" text-anchor="middle">Advanced Photonics & Biophysics</text>
    </svg>`,
  },
  'administration': {
    id: 'administration',
    name: 'Administration Center & Clocktower',
    code: 'ADM',
    building: 'South Quad Clocktower',
    description: 'Central hub for campus governance, admissions, registrar services, and student affairs. Anchored by the historic Centennial Clocktower.',
    markerPosition: { x: 0, y: 1.5, z: 46 },
    accentColor: '#f59e0b',
    programs: [
      'Office of Academic Affairs',
      'University Admissions & Financial Aid',
      'Global Exchange & Study Abroad',
      'Career Advancement Center',
    ],
    svgIllustration: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="100%" height="100%">
      <rect width="400" height="240" fill="#1c1917" rx="12"/>
      <rect x="180" y="40" width="40" height="130" fill="#78716c"/>
      <polygon points="175,40 200,15 225,40" fill="#d97706"/>
      <circle cx="200" cy="70" r="12" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
      <line x1="200" y1="70" x2="200" y2="64" stroke="#78350f" stroke-width="2"/>
      <line x1="200" y1="70" x2="206" y2="70" stroke="#78350f" stroke-width="2"/>
      <text x="200" y="215" fill="#fde68a" font-size="16" font-family="sans-serif" text-anchor="middle">Historic Centennial Clocktower</text>
    </svg>`,
  },
};

export function getDepartmentById(id: string): DepartmentRecord | undefined {
  return DEPARTMENTS[id];
}

export function getAllDepartments(): DepartmentRecord[] {
  return Object.values(DEPARTMENTS);
}

export function isValidSvgMarkup(svg: string): boolean {
  if (!svg || typeof svg !== 'string') return false;
  const trimmed = svg.trim();
  const startsWithSvg = trimmed.startsWith('<svg') || trimmed.startsWith('<?xml');
  const endsWithSvg = trimmed.endsWith('</svg>');
  const hasViewBox = trimmed.includes('viewBox=') || (trimmed.includes('width=') && trimmed.includes('height='));
  return startsWithSvg && endsWithSvg && hasViewBox;
}

describe('DepartmentData & Asset Integrity', () => {
  // Tier 1: Feature Coverage (F6, F8)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F6.1: Exactly 4 cardinal campus departments are configured', () => {
      const depts = getAllDepartments();
      expect(depts).toHaveLength(4);
      const ids = depts.map(d => d.id).sort();
      expect(ids).toEqual(['administration', 'arts-humanities', 'computer-science', 'science-innovation']);
    });

    it('T1.F6.2: All info-node marker positions match coordinates contract at y = 1.5m', () => {
      const cs = getDepartmentById('computer-science')!;
      expect(cs.markerPosition).toEqual({ x: 0, y: 1.5, z: -46 });

      const arts = getDepartmentById('arts-humanities')!;
      expect(arts.markerPosition).toEqual({ x: 46, y: 1.5, z: 0 });

      const science = getDepartmentById('science-innovation')!;
      expect(science.markerPosition).toEqual({ x: -46, y: 1.5, z: 0 });

      const admin = getDepartmentById('administration')!;
      expect(admin.markerPosition).toEqual({ x: 0, y: 1.5, z: 46 });
    });

    it('T1.F8.1: Each department includes non-empty name, building, description, and accent color', () => {
      for (const dept of getAllDepartments()) {
        expect(dept.name.trim().length).toBeGreaterThan(5);
        expect(dept.building.trim().length).toBeGreaterThan(3);
        expect(dept.description.trim().length).toBeGreaterThan(20);
        expect(dept.accentColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      }
    });

    it('T1.F8.2: Each department has at least 3 academic programs / service offerings', () => {
      for (const dept of getAllDepartments()) {
        expect(dept.programs.length).toBeGreaterThanOrEqual(3);
        for (const prog of dept.programs) {
          expect(prog.trim().length).toBeGreaterThan(3);
        }
      }
    });

    it('T1.F8.3: Each department has a valid, standalone inline SVG illustration', () => {
      for (const dept of getAllDepartments()) {
        expect(isValidSvgMarkup(dept.svgIllustration)).toBe(true);
        expect(dept.svgIllustration).toContain('viewBox="0 0 400 240"');
      }
    });
  });

  // Tier 2: Boundary & Corner Cases (F6, F8)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F8.b1: Querying non-existent department ID returns undefined safely', () => {
      expect(getDepartmentById('non-existent')).toBeUndefined();
      expect(getDepartmentById('')).toBeUndefined();
      expect(getDepartmentById('null')).toBeUndefined();
    });

    it('T2.F8.b2: SVG validator rejects corrupted or unclosed SVG strings', () => {
      expect(isValidSvgMarkup('')).toBe(false);
      expect(isValidSvgMarkup('<svg>Missing closing tag')).toBe(false);
      expect(isValidSvgMarkup('<div>Not SVG</div>')).toBe(false);
      expect(isValidSvgMarkup('<svg></svg>')).toBe(false); // Missing viewBox/dimensions
    });

    it('T2.F8.b3: Department IDs are URL and DOM selector safe (kebab-case, no spaces or special chars)', () => {
      for (const dept of getAllDepartments()) {
        expect(dept.id).toMatch(/^[a-z0-9-]+$/);
      }
    });

    it('T2.F8.b4: No duplicate marker coordinates across departments', () => {
      const positions = getAllDepartments().map(d => `${d.markerPosition.x},${d.markerPosition.y},${d.markerPosition.z}`);
      const uniquePositions = new Set(positions);
      expect(uniquePositions.size).toBe(positions.length);
    });

    it('T2.F8.b5: Description text contains no unescaped raw HTML script tags', () => {
      for (const dept of getAllDepartments()) {
        expect(dept.description).not.toContain('<script');
        expect(dept.name).not.toContain('<script');
      }
    });
  });
});
