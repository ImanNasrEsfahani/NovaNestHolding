import { fireEvent, render, screen } from '@testing-library/react';
import DesktopMenu from '@/components/common/DesktopMenu';
import type { MenuEntry } from '@/components/common/menuTypes';

const entries: MenuEntry[] = [
  { label: 'Services', href: '#', type: 'dropdown', submenuItems: [{ label: 'Investment', href: '/en/investment' }] },
  { label: 'Forms', href: '#', type: 'dropdown', submenuItems: [{ label: 'Join Our Team', href: '/en/join-our-team' }] },
];

describe('DesktopMenu disclosure navigation', () => {
  it('toggles on button activation and keeps closed links out of accessibility tree', () => {
    render(<DesktopMenu menuItems={entries} />);
    const trigger = screen.getByRole('button', { name: 'Services' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Investment' })).not.toBeInTheDocument();
    expect(document.getElementById(trigger.getAttribute('aria-controls')!)).toHaveAttribute('hidden');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Investment' })).toHaveAttribute('href', '/en/investment');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
  it('closes on Escape and restores focus to trigger', () => {
    render(<DesktopMenu menuItems={entries} />);
    const trigger = screen.getByRole('button', { name: 'Services' });
    fireEvent.click(trigger);
    const link = screen.getByRole('link', { name: 'Investment' });
    link.focus();
    fireEvent.keyDown(link, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
  it('closes when focus leaves or another dropdown opens', () => {
    render(<DesktopMenu menuItems={entries} />);
    const services = screen.getByRole('button', { name: 'Services' });
    const forms = screen.getByRole('button', { name: 'Forms' });
    fireEvent.click(services);
    fireEvent.blur(services, { relatedTarget: forms });
    expect(services).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(forms);
    expect(forms).toHaveAttribute('aria-expanded', 'true');
    fireEvent.pointerDown(document.body);
    expect(forms).toHaveAttribute('aria-expanded', 'false');
  });
});
