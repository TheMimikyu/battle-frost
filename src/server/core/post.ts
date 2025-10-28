import { context, reddit } from '@devvit/web/server';

export const createPost = async () => {
  const { subredditName } = context;
  if (!subredditName) {
    throw new Error('subredditName is required');
  }

  return await reddit.submitCustomPost({
    splash: {
      // Splash screen customization for Frostfall
      appDisplayName: 'Frostfall: Defense of the Town',
      buttonLabel: '🧙‍♂️ Defend the Town',
      description:
        'A roguelike fantasy defense game. Protect your Town Centre from waves of White Walkers as a powerful wizard!',
      heading: 'The White Walkers are Coming!',
    },
    postData: {
      gameType: 'frostfall',
      version: '1.0.0',
    },
    subredditName: subredditName,
    title: 'Frostfall: Defense of the Town - Can you survive the endless winter?',
  });
};
