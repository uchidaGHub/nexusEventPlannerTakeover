import React from 'react';
import './index.css';
import { GameInstance, GameState, SafeDatabaseUser } from '../../../../../types/types';
import { inviteUserToGame } from '../../../../../services/gamesService';
import UsersListPage from '../../../usersListPage';
import useUserContext from '../../../../../hooks/useUserContext';

/**
 * Component to display a game card with details about a specific game instance.
 * @param game The game instance to display.
 * @param handleJoin Function to handle joining the game. Takes the game ID as an argument.
 * @returns A React component rendering the game details and a join button if the game is waiting to start.
 */
const GameCard = ({
  game,
  handleJoin,
}: {
  game: GameInstance<GameState>;
  handleJoin: (gameID: string) => void;
}) => {
  const { user } = useUserContext();
  const [showInviteForm, setShowInviteForm] = React.useState(false);
  const [inviteError, setInviteError] = React.useState<string | null>(null);

  /**
   * Handles inviting a user to the game.
   * @param selectedUser The user to invite to the game.
   */
  const handleInviteUser = async (selectedUser: SafeDatabaseUser) => {
    try {
      await inviteUserToGame(game.gameID, user.username, selectedUser.username);
      setInviteError(null);
      setShowInviteForm(false);
    } catch (error) {
      setInviteError('Join the game in order to invite someone else to play!');
    }
  };

  return (
    <div className='game-item'>
      <p>
        <strong>Game ID:</strong> {game.gameID} | <strong>Status:</strong> {game.state.status}
      </p>
      <ul className='game-players'>
        {game.players.map((player: string) => (
          <li key={`${game.gameID}-${player}`}>{player}</li>
        ))}
      </ul>
      {game.state.status === 'WAITING_TO_START' && (
        <div className='game-actions'>
          <button className='btn-join-game' onClick={() => handleJoin(game.gameID)}>
            Join Game
          </button>
          <button
            className='btn-invite-player'
            onClick={() => {
              if (!game.players.includes(user.username)) {
                setInviteError('Join the game in order to invite someone else to play!');
              } else {
                setShowInviteForm(true);
              }
            }}>
            Invite Player
          </button>
        </div>
      )}
      {inviteError && <div className='game-error'>{inviteError}</div>}

      {showInviteForm && (
        <div className='invite-form-overlay' onClick={() => setShowInviteForm(false)}>
          <div className='invite-form' onClick={e => e.stopPropagation()}>
            <h3>Invite to Game</h3>
            <button className='close-btn' onClick={() => setShowInviteForm(false)}>
              ✖
            </button>
            <UsersListPage handleUserSelect={handleInviteUser} selectedUsernames={game.players} />
          </div>
        </div>
      )}
    </div>
  );
};

export default GameCard;
