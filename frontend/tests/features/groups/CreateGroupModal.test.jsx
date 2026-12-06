import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGroup, uploadGroupPicture } from '../../../src/api/groups';
import CreateGroupModal from '../../../src/features/groups/CreateGroupModal';
import { makeFile, renderWithProviders } from '../../support/renderWithProviders';

vi.mock('../../../src/api/groups');

const FRIENDS = [
  { id: 2, name: 'Leon', html_name: 'Leon', avatar_url: null },
  { id: 3, name: 'Ada', html_name: 'Ada', avatar_url: null },
];

function renderModal() {
  const onClose = vi.fn();
  const result = renderWithProviders(null, {
    url: '/',
    friends: { friends: FRIENDS },
    routes: <Route path="/" element={<CreateGroupModal onClose={onClose} />} />,
  });
  return { ...result, onClose };
}

describe('CreateGroupModal', () => {
  beforeEach(() => {
    vi.mocked(createGroup).mockResolvedValue({ id: 42 });
    vi.mocked(uploadGroupPicture).mockResolvedValue(null);
  });

  it('creates a group with the chosen friends and picture, then opens it', async () => {
    const { onClose, groups } = renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Create group' });

    expect(within(dialog).getByRole('button', { name: 'Create group' })).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('Group name'), 'Raccoon City');
    await userEvent.type(within(dialog).getByLabelText(/Subtitle/), 'S.T.A.R.S.');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Leon' }));
    expect(within(dialog).getByText('1 selected')).toBeInTheDocument();
    const picture = makeFile('g.png', 100, 'image/png');
    await userEvent.upload(screen.getByTestId('group-picture-input'), picture);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create group' }));

    expect(createGroup).toHaveBeenCalledWith({ name: 'Raccoon City', title: 'S.T.A.R.S.', userIds: [2] });
    expect(uploadGroupPicture).toHaveBeenCalledWith(42, picture);
    expect(groups.reload).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(await screen.findByText('route:/groups/42')).toBeInTheDocument();
  });

  it('filters friends and shows server errors', async () => {
    vi.mocked(createGroup).mockRejectedValue({ status: 422, data: { errors: { user_ids: ['You can only add your friends.'] } } });
    renderModal();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search friends' }), 'ad');
    expect(screen.queryByRole('checkbox', { name: 'Leon' })).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Group name'), 'X{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('You can only add your friends.');
  });

  it('works without friends', () => {
    renderWithProviders(<CreateGroupModal onClose={vi.fn()} />, { friends: { friends: [] } });
    expect(screen.getByText(/Add friends first/)).toBeInTheDocument();
  });
});
