import { fireEvent, render, screen, within } from '@testing-library/react';
import Footer from './Footer';
import type { FooterHubs } from '@/lib/directory/footer-hubs';

const setLanguage = vi.fn();

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', setLanguage, t: (key: string) => key }),
}));

vi.mock('@/components/ui/logo', () => ({
  Logo: ({ href }: { href: string }) => <a href={href}>logo</a>,
}));

const names = (value: string) => ({ en: value, es: value, de: value, fr: value });

const hubs: FooterHubs = {
  landmarks: [
    { slug: 'sagrada-familia', path: '/spain/barcelona/near/sagrada-familia', names: names('Sagrada Família'), count: 9, dot: { x: 600, y: 500 } },
  ],
  areas: [{ slug: 'el-raval', path: '/spain/barcelona/clubs/el-raval', names: names('El Raval'), count: 7, dot: { x: 500, y: 740 } }],
};

describe('Footer', () => {
  it('links every destination once and never the retired /spain/barcelona page', () => {
    const { container } = render(<Footer hubs={hubs} />);
    const hrefs = Array.from(container.querySelectorAll('a[href^="/en"]')).map((a) => a.getAttribute('href'));

    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).not.toContain('/en/spain/barcelona');
    expect(hrefs).toEqual(
      expect.arrayContaining([
        '/en/spain/barcelona/clubs',
        '/en/spain/barcelona/best-cannabis-clubs',
        '/en/spain/barcelona/guides/how-to-join-a-cannabis-club',
        '/en/spain/barcelona/near',
        '/en/spain/barcelona/near/sagrada-familia',
        '/en/spain/barcelona/clubs/el-raval',
        '/en/editorial',
        '/en/safety-kit',
        '/en/editorial/legal',
        '/en/verification',
        '/en/mission',
        '/en/contact',
        '/en/privacy',
        '/en/terms',
        '/en/cookies',
      ])
    );
  });

  it('keeps the cookie settings button and the language switcher', () => {
    render(<Footer hubs={hubs} />);
    expect(screen.getByRole('button', { name: 'footer.new.about.cookie_settings' })).toBeInTheDocument();

    const switcher = screen.getByRole('group', { name: 'footer.v2.language' });
    expect(within(switcher).getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(switcher).getByRole('button', { name: 'Español' }));
    expect(setLanguage).toHaveBeenCalledWith('es');
  });

  it('collapses groups behind disclosure buttons on small screens', () => {
    render(<Footer hubs={hubs} />);
    const toggle = screen.getByRole('button', { name: 'footer.new.columns.learn' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders without hub data (no chips, core links intact)', () => {
    const { container } = render(<Footer />);
    expect(container.querySelector('a[href="/en/spain/barcelona/near"]')).toBeNull();
    expect(container.querySelector('a[href="/en/spain/barcelona/clubs"]')).not.toBeNull();
  });
});
