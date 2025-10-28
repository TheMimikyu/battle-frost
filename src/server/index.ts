import express from 'express';
import { ApiResponse, SaveScoreRequest, LeaderboardEntry } from '../shared/types/api.js';
import { redis, createServer, context } from '@devvit/web/server';
import { createPost } from './core/post.js';

const app = express();

// Middleware for JSON body parsing
app.use(express.json());
// Middleware for URL-encoded body parsing
app.use(express.urlencoded({ extended: true }));
// Middleware for plain text body parsing
app.use(express.text());

const router = express.Router();

// Save high score
router.post<Record<string, never>, ApiResponse<void>, SaveScoreRequest>(
  '/api/save-score',
  async (req, res): Promise<void> => {
    try {
      const { score, wave, username } = req.body;
      const { postId } = context;

      if (!postId) {
        res.status(400).json({
          success: false,
          error: 'postId is required but missing from context',
        });
        return;
      }

      // Save to leaderboard (top 10)
      const leaderboardKey = `leaderboard:${postId}`;
      const entry: LeaderboardEntry = {
        username: username || 'Anonymous',
        score,
        wave,
        timestamp: Date.now(),
      };

      await redis.zAdd(leaderboardKey, { score, member: JSON.stringify(entry) });

      // Keep only top 10 scores
      await redis.zRemRangeByRank(leaderboardKey, 0, -11);

      res.json({ success: true });
    } catch (error) {
      console.error('Error saving score:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to save score',
      });
    }
  }
);

// Get leaderboard
router.get<Record<string, never>, ApiResponse<LeaderboardEntry[]>>(
  '/api/leaderboard',
  async (_req, res): Promise<void> => {
    try {
      const { postId } = context;

      if (!postId) {
        res.status(400).json({
          success: false,
          error: 'postId is required but missing from context',
        });
        return;
      }

      const leaderboardKey = `leaderboard:${postId}`;
      const entries = await redis.zRange(leaderboardKey, 0, 9, {
        by: 'rank',
        reverse: true,
      });

      const leaderboard: LeaderboardEntry[] = entries.map((entry) => JSON.parse(entry.member));

      res.json({
        success: true,
        data: leaderboard,
      });
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch leaderboard',
      });
    }
  }
);

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

// Use router middleware
app.use(router);

// Get port from environment variable with fallback
const port = process.env.WEBBIT_PORT || 3000;

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(port, () => console.log(`http://localhost:${port}`));
