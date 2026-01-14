import React, { useState } from 'react';
import './index.css';
import NimGamePage from '../nimGamePage';
import useGamePage from '../../../../hooks/useGamePage';
import { GameInstance, NimGameState, SafeDatabaseUser } from '../../../../types/types';
import { inviteUserToGame } from '../../../../services/gamesService';
import useUserContext from '../../../../hooks/useUserContext';
import UsersListPage from '../../usersListPage';

/**
 * Component to display the game page for a specific game type, including controls and game state.
 * @returns A React component rendering:
 * - A header with the game title and current game status.
 * - A "Leave Game" button to exit the current game.
 * - The game component specific to the game type (e.g., `NimGamePage` for "Nim").
 * - An error message if an error occurs during the game.
 * - A user selection dropdown for inviting players to the game.
 */
const GamePage = () => {
  const { gameInstance, error, handleLeaveGame } = useGamePage();
  const { user } = useUserContext();
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  /**
   * Renders the appropriate game component based on the game type.
   * @param gameType The type of the game to render (e.g., "Nim").
   * @returns A React component corresponding to the specified game type, or a
   * fallback message for unknown types.
   */
  const renderGameComponent = (gameType: string) => {
    if (!gameInstance) return null;

    switch (gameType) {
      case 'Nim':
        return <NimGamePage gameInstance={gameInstance as GameInstance<NimGameState>} />;
      default:
        return <div>Unknown game type</div>;
    }
  };

  /**
   * Handles inviting a user to the game.
   * @param selectedUser The user to invite to the game.
   */
  const handleInviteUser = async (selectedUser: SafeDatabaseUser) => {
    if (!gameInstance) return;
    try {
      await inviteUserToGame(gameInstance.gameID, user.username, selectedUser.username);
      setInviteError(null);
      setShowInviteForm(false);
    } catch (err) {
      setInviteError('Failed to invite user to game');
    }
  };

  return (
    <div className='game-page'>
      <header className='game-header'>
        <h1>Nim Game</h1>
        <p className='game-status'>
          Status: {gameInstance ? gameInstance.state.status : 'Not started'}
        </p>
      </header>

      <div className='game-controls'>
        {gameInstance && gameInstance.state.status === 'WAITING_TO_START' && (
          <button className='btn-invite-player' onClick={() => setShowInviteForm(true)}>
            Invite Player
          </button>
        )}
        <button className='btn-leave-game' onClick={handleLeaveGame}>
          Leave Game
        </button>
      </div>

      {gameInstance && renderGameComponent(gameInstance.gameType)}

      {error && <div className='game-error'>{error}</div>}
      {inviteError && <div className='game-error'>{inviteError}</div>}

      {showInviteForm && (
        <div className='invite-form-overlay' onClick={() => setShowInviteForm(false)}>
          <div className='invite-form' onClick={e => e.stopPropagation()}>
            <h3>Invite to Game</h3>
            <button className='close-btn' onClick={() => setShowInviteForm(false)}>
              ✖
            </button>
            <UsersListPage
              handleUserSelect={handleInviteUser}
              selectedUsernames={gameInstance?.players || []}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default GamePage;
