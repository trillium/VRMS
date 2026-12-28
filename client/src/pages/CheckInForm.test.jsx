import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CheckInForm from './CheckInForm';

const userId = '507f1f77bcf86cd799439011';
const json = (body, status = 200) => ({
  ok: status < 300,
  status,
  statusText: String(status),
  json: async () => body,
});

const renderReturning = async (checkInStatus) => {
  const fetchMock = vi.fn(async (url) => {
    if (url === '/api/questions') return json([]);
    if (url === '/api/checkuser') return json({ user: { _id: userId } });
    if (url === '/api/checkins/returning') return json({}, checkInStatus);
    return json({}, 401);
  });
  vi.stubGlobal('fetch', fetchMock);

  const history = { push: vi.fn() };
  const { container } = render(
    <CheckInForm
      match={{ params: { userType: 'returningUser' } }}
      location={{ pathname: '/checkIn/returningUser', search: '?eventId=event1' }}
      history={history}
    />,
  );
  fireEvent.change(container.querySelector('input[name="email"]'), {
    target: { value: 'volunteer@example.com' },
  });
  // The button reads "CHECKING IN..." until the questions have loaded.
  fireEvent.click(await screen.findByText('CHECK IN'));
  return { fetchMock, history };
};

describe('returning-user check-in', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('checks in without calling the admin-only user update', async () => {
    const { fetchMock, history } = await renderReturning(201);

    await waitFor(() => expect(history.push).toHaveBeenCalledWith('/success'));

    const urls = fetchMock.mock.calls.map(([url]) => url);
    expect(urls).not.toContain(`/api/users/${userId}`);
    const [, options] = fetchMock.mock.calls.find(([url]) => url === '/api/checkins/returning');
    expect(JSON.parse(options.body)).toEqual({ userId, eventId: 'event1' });
  });

  it('shows an error and allows a retry when the check-in fails', async () => {
    const { history } = await renderReturning(400);

    await waitFor(() => expect(screen.getByText('Check-in failed. Please try again.')).toBeTruthy());

    expect(screen.getByText('CHECK IN')).toBeTruthy();
    expect(history.push).not.toHaveBeenCalled();
  });
});
