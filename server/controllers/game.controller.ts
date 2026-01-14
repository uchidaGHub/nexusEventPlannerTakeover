import express, { Response, Request } from 'express';
import {
  FakeSOSocket,
  CreateGameRequest,
  GameMovePayload,
  GameRequest,
  GetGamesRequest,
} from '../types/types';
import findGames from '../services/game.service';
import GameManager from '../services/games/gameManager';
import { GAME_TYPES } from '../types/constants';
import { createNotification } from '../services/notification.service';

/**
 * Express controller for handling game-related requests,
 * including creating, joining, leaving games, and fetching games.
 * @param socket The socket instance used for emitting game updates and errors.
 * @returns An Express router with endpoints for game actions.
 */
const gameController = (socket: FakeSOSocket) => {
  const router = express.Router(); /**
   * Validates the request for creating a game.
   * @param req The request object containing the game type.
   * @returns A boolean indicating whether the request is valid.
   */

  const isCreateGameRequestValid = (req: CreateGameRequest) =>
    !!req.body && !!req.body.gameType && GAME_TYPES.includes(req.body.gameType); /**
   * Validates the request for game actions like joining or leaving the game.
   * @param req The request object containing game ID and player ID.
   * @returns A boolean indicating whether the request is valid.
   */

  const isGameRequestValid = (req: GameRequest) =>
    !!req.body && !!req.body.gameID && !!req.body.playerID; /**
   * Validates the request for inviting a player to a game.
   * @param req The request object containing game ID, inviter ID, and invitee ID.
   * @returns A boolean indicating whether the request is valid.
   */

  const isInvitePlayerRequestValid = (req: Request) =>
    !!req.body && !!req.body.gameID && !!req.body.inviterID && !!req.body.inviteeID; /**
   * Creates a new game based on the provided game type and responds with the created game or an error message.
   * @param req The request object containing the game type.
   * @param res The response object to send the result.
   */

  const createGame = async (req: CreateGameRequest, res: Response) => {
    try {
      if (!isCreateGameRequestValid(req)) {
        res.status(400).send('Invalid request');
        return;
      }

      const { gameType } = req.body;

      const newGame = await GameManager.getInstance().addGame(gameType);

      if (typeof newGame !== 'string') {
        throw new Error(newGame.error);
      }

      res.status(200).json(newGame);
    } catch (error) {
      res.status(500).send(`Error when creating game: ${(error as Error).message}`);
    }
  }; /**
   * Handles a request to join a game.
   *
   * @param req The HTTP request containing the game ID and user ID.
   * @param res The HTTP response.
   */

  const joinGameHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!isGameRequestValid(req)) {
        res.status(400).send('Invalid request');
        return;
      }

      const { gameID, playerID } = req.body;

      // Check if game exists first
      const game = GameManager.getInstance().getGame(gameID);
      if (!game) {
        res.status(404).json({ message: 'Game not found' });
        return;
      }

      // Check if player is already in the game
      if (game.players.includes(playerID)) {
        res.status(400).json({ message: 'You are already a part of this game' });
        return;
      }

      const updatedGame = await GameManager.getInstance().joinGame(gameID, playerID);

      if ('error' in updatedGame) {
        throw new Error(updatedGame.error);
      }

      // Emit to all players including the one who just joined
      socket.emit('gameUpdate', { gameInstance: updatedGame });
      socket.to(gameID).emit('gameUpdate', { gameInstance: updatedGame });

      res.status(200).json(updatedGame);
    } catch (error) {
      res.status(500).send(`Error when joining game: ${(error as Error).message}`);
    }
  }; /**
   * Leaves the game with the specified game ID and player ID, and emits the updated game state.
   * @param req The request object containing the game ID and player ID.
   * @param res The response object to send the result.
   */

  const leaveGame = async (req: GameRequest, res: Response) => {
    try {
      if (!isGameRequestValid(req)) {
        res.status(400).send('Invalid request');
        return;
      }

      const { gameID, playerID } = req.body;

      const game = await GameManager.getInstance().leaveGame(gameID, playerID);

      if ('error' in game) {
        throw new Error(game.error);
      }

      socket.to(gameID).emit('gameUpdate', { gameInstance: game });
      res.status(200).json(game);
    } catch (error) {
      res.status(500).send(`Error when leaving game: ${(error as Error).message}`);
    }
  }; /**
   * Fetches games based on optional game type and status query parameters, and responds with the list of games.
   * @param req The request object containing the query parameters for filtering games.
   * @param res The response object to send the result.
   */

  const getGames = async (req: GetGamesRequest, res: Response) => {
    try {
      const { gameType, status } = req.query;

      const games = await findGames(gameType, status);

      res.status(200).json(games);
    } catch (error) {
      res.status(500).send(`Error when getting games: ${(error as Error).message}`);
    }
  }; /**
   * Handles a game move by applying the move to the game state, emitting updates to all players, and saving the state.
   * @param gameMove The payload containing the game ID and move details.
   * @throws Error if applying the move or saving the game state fails.
   */

  const playMove = async (gameMove: GameMovePayload): Promise<void> => {
    const { gameID, move } = gameMove;

    try {
      const game = GameManager.getInstance().getGame(gameID);

      if (game === undefined) {
        throw new Error('Game requested does not exist');
      }

      game.applyMove(move);
      socket.to(gameID).emit('gameUpdate', { gameInstance: game.toModel() });

      await game.saveGameState();

      if (game.state.status === 'OVER') {
        GameManager.getInstance().removeGame(gameID);
      }
    } catch (error) {
      socket.to(gameID).emit('gameError', {
        player: move.playerID,
        error: (error as Error).message,
      });
    }
  }; /**
   * Invites a player to a game and sends a notification.
   * @param req The request object containing the game ID, inviter ID, and invitee ID.
   * @param res The response object to send the result.
   */

  const invitePlayer = async (req: Request, res: Response) => {
    try {
      if (!isInvitePlayerRequestValid(req)) {
        res.status(400).send('Invalid request');
        return;
      }

      const { gameID, inviterID, inviteeID } = req.body;

      const game = GameManager.getInstance().getGame(gameID);

      if (game === undefined) {
        throw new Error('Game requested does not exist');
      } // Check if the inviter is already in the game

      if (!game.players.includes(inviterID)) {
        throw new Error('Only players in the game can send invitations');
      } // Check if the invitee is already in the game

      if (game.players.includes(inviteeID)) {
        throw new Error('Player is already in the game');
      } // Create a notification for the invitee

      const notification = await createNotification({
        message: `You have been invited to join a ${game.gameType} game`,
        user: inviteeID,
        notificationType: 'game',
        link: `/games/${gameID}`,
      });

      if ('error' in notification) {
        throw new Error(notification.error);
      } // Emit the notification to the invitee

      socket.to(inviteeID).emit('notificationUpdate', {
        _id: notification._id.toString(),
        message: notification.message,
        user: notification.user,
        notificationType: notification.notificationType,
        link: notification.link || `/games/${gameID}`,
        read: false,
      });

      res.status(200).json({ message: 'Invitation sent successfully' });
    } catch (error) {
      res.status(500).send(`Error when inviting player: ${(error as Error).message}`);
    }
  }; // Initialize socket for notifications

  socket.on('connection', conn => {
    conn.on('joinGame', (gameID: string) => {
      conn.join(gameID);
    });

    conn.on('leaveGame', (gameID: string) => {
      conn.leave(gameID);
    });

    conn.on('joinUserRoom', (username: string) => {
      conn.join(username);
    });

    conn.on('makeMove', playMove);
  }); // Register routes

  router.post('/create', createGame);
  router.post('/join', joinGameHandler);
  router.post('/leave', leaveGame);
  router.get('/games', getGames);
  router.post('/invite', invitePlayer);

  return router;
};

export default gameController;
