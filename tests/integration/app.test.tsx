import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App.tsx';

function resetUrl(search = '') {
  window.history.replaceState(null, '', `/${search}`);
}

describe('FileSure Company Search integration', () => {
  beforeEach(() => {
    resetUrl('');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('shows welcoming initial state with example queries and Browse all action', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /search indian companies/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /browse all 600/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manthan Logistics' })).toBeInTheDocument();
  });

  it('executes exact search immediately on Search button click and Enter key', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/search by company name/i);
    await user.type(input, 'U63241UP2023PTC100000');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByText('Chandika Textiles Private Limited')).toBeInTheDocument();
    expect(screen.getByText('Exact company number')).toBeInTheDocument();
    expect(window.location.search).toContain('q=U63241UP2023PTC100000');
  });

  it('surfaces former-name matches clearly with former name displayed', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Everline Foods Pvt Ltd' }));

    expect(await screen.findByText('Quillon Agro India Private Limited')).toBeInTheDocument();
    expect(screen.getByText(/formerly known as/i)).toBeInTheDocument();
    expect(screen.getByText(/exact former name match/i)).toBeInTheDocument();
  });

  it('applies state and status filters, preserves query on clear filters, and preserves filters on clear search', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/search by company name/i);
    await user.type(input, 'Manthan Logistics Private Limited');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    const stateSelect = screen.getByLabelText(/^state$/i);
    await user.selectOptions(stateSelect, 'Telangana');
    expect(window.location.search).toContain('state=Telangana');

    // Clear search preserves state filter
    await user.click(screen.getByRole('button', { name: /clear search query/i }));
    expect(stateSelect).toHaveValue('Telangana');
    expect(window.location.search).toContain('state=Telangana');

    // Re-enter query and clear filters preserves query
    await user.type(input, 'Manthan Logistics Private Limited{Enter}');
    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(input).toHaveValue('Manthan Logistics Private Limited');
    expect(stateSelect).toHaveValue('');
  });

  it('distinguishes filtered-out no-results from true no-results', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByLabelText(/search by company name/i),
      'U63241UP2023PTC100000{Enter}',
    );
    await user.selectOptions(screen.getByLabelText(/^state$/i), 'Gujarat');

    expect(
      await screen.findByText(/matching companies are hidden by filters/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /clear filters to see 1/i }));
    expect(await screen.findByText('Chandika Textiles Private Limited')).toBeInTheDocument();
  });

  it('shows no-results recovery and clickable suggestions for close misses', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByLabelText(/search by company name/i),
      'Bluepeak Trading Mumbai{Enter}',
    );
    expect(
      await screen.findByRole('heading', { name: /no matching companies found/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/did you mean/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bluepeak' }));
    expect(
      await screen.findByText(/companies/i, { selector: '#results-heading' }),
    ).toBeInTheDocument();
  });

  it('handles punctuation-only invalid input cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/search by company name/i), '@@@{Enter}');
    expect(
      await screen.findByRole('heading', { name: /no searchable letters or numbers found/i }),
    ).toBeInTheDocument();
  });

  it('clamps over-long pasted queries to 200 chars and shows visible notice', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/search by company name/i);
    const overLong = 'A'.repeat(240);
    await user.click(input);
    await user.paste(overLong);

    await waitFor(() => {
      expect((input as HTMLInputElement).value.length).toBe(200);
    });
    expect(screen.getByText(/query shortened from/i)).toBeInTheDocument();
    expect(screen.getByText(/240/)).toBeInTheDocument();
  });

  it('copies company number (CIN) with accessible feedback', async () => {
    const user = userEvent.setup();
    const writeSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'U63241UP2023PTC100000' }));
    const copyBtn = await screen.findByRole('button', { name: /copy cin u63241up2023ptc100000/i });
    await user.click(copyBtn);

    expect(writeSpy).toHaveBeenCalledWith('U63241UP2023PTC100000');
    expect(await within(copyBtn).findByText('Copied')).toBeInTheDocument();
  });

  it('restores query, filters, and sort from URL parameters and degrades invalid filters gracefully', async () => {
    resetUrl('?q=Manthan&state=InvalidState&status=Active&sort=name_desc');
    render(<App />);

    const input = screen.getByLabelText(/search by company name/i);
    expect(input).toHaveValue('Manthan');
    expect(screen.getByLabelText(/^state$/i)).toHaveValue('');
    expect(screen.getByLabelText(/^status$/i)).toHaveValue('Active');
    expect(screen.getByLabelText(/sort by/i)).toHaveValue('name_desc');
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  });

  it('updates state and status facet counts to match active search context', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Manthan Logistics' }));
    const stateSelect = screen.getByLabelText(/^state$/i);
    expect(
      within(stateSelect).getByRole('option', { name: /karnataka \(1\)/i }),
    ).toBeInTheDocument();
  });

  it('paginates browse-all results after filtering', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /browse all 600/i }));
    expect(screen.getAllByRole('article')).toHaveLength(20);
    expect(screen.getByText(/page 1 of 30/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(screen.getByText(/page 2 of 30/i)).toBeInTheDocument();
  });
});
