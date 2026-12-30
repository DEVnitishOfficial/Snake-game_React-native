import type { OutReason } from '../group-engine';
import { describeOuts, describeSettings, describeWinners, inviteText } from '../group-options';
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

describe('who went out', () => {
  const news = (outs: [string, OutReason][], myId = 'p9', room = members) =>
    describeOuts(
      outs.map(([playerId, reason]) => ({ type: 'out', playerId, reason })),
      room,
      myId,
    );

  it('names one player and how', () => {
    expect(news([['p2', 'hitWall']])).toEqual(['Ravi hit the wall']);
    expect(news([['p2', 'bitSelf']])).toEqual(['Ravi bit their own tail']);
    expect(news([['p2', 'left']])).toEqual(['Ravi left the game']);
  });

  it('speaks to the player it happened to', () => {
    expect(news([['p2', 'bitSelf']], 'p2')).toEqual(['You bit your own tail']);
    expect(news([['p1', 'hitWall'], ['p2', 'hitWall']], 'p2')).toEqual([
      'You and Asha hit the wall',
    ]);
  });

  it('puts players who went out in the same way on one short line', () => {
    expect(news([['p1', 'bitSelf'], ['p3', 'hitWall'], ['p2', 'bitSelf']])).toEqual([
      'Meera hit the wall',
      'Asha and Ravi bit their own tails',
    ]);
    const crowd = Array.from({ length: 5 }, (_, i) => ({ ...members[0], id: `c${i}`, name: `P${i}` }));
    expect(news(crowd.map(({ id }) => [id, 'hitWall']), 'p9', crowd)).toEqual([
      'P0, P1 and 3 others hit the wall',
    ]);
  });

  it('says nothing about eating', () => {
    expect(describeOuts([{ type: 'ate', playerId: 'p1' }], members, 'p1')).toEqual([]);
  });
});

it('describes the settings for guests', () => {
  expect(describeSettings(DEFAULT_GROUP)).toBe('5 min · Speed 4');
});

it('invites with the code and a link that fills it in', () => {
  expect(inviteText('K7PQ2', 'https://x.app')).toBe(
    'Play Snake Rush with me! Room code: K7PQ2\nhttps://x.app/friends?code=K7PQ2',
  );
});
