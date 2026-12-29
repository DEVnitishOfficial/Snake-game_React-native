import { describeSettings, describeWinners, inviteText } from '../group-options';
import { DEFAULT_GROUP, type RoomMember } from '../group-protocol';
import { DEFAULT_SKIN } from '../skins';

const members: RoomMember[] = ['Asha', 'Ravi', 'Meera'].map((name, i) => ({
  id: `p${i + 1}`,
  name,
  skin: DEFAULT_SKIN,
  away: false,
  left: false,
}));

it.each([
  [['p1'], 'p1', 'You win!'],
  [['p2'], 'p1', 'Ravi wins!'],
  [['p1', 'p2'], 'p1', 'Ravi and you share the win'],
  [['p2', 'p3'], 'p1', 'Ravi and Meera share the win'],
  [['p1', 'p2', 'p3'], 'p3', 'Asha, Ravi and you share the win'],
])('announces %p to %s', (winners, myId, text) => {
  expect(describeWinners({ winners, ranking: [] }, members, myId)).toBe(text);
});

it('describes the settings for guests', () => {
  expect(describeSettings(DEFAULT_GROUP)).toBe('5 min · Speed 4');
});

it('invites with the code and a link that fills it in', () => {
  expect(inviteText('K7PQ2', 'https://x.app')).toBe(
    'Play Snake Rush with me! Room code: K7PQ2\nhttps://x.app/friends?code=K7PQ2',
  );
});
