import { useEffect, useState } from 'react';
import { spaceAPI } from '../services/api';
import  type {Space}  from '../types/index';
import './SpaceSelector.css';

interface SpaceSelectorProps {
  onSelectSpace: (spaceId: string) => void;
}

export const SpaceSelector = ({ onSelectSpace }: SpaceSelectorProps) => {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [newSpaceDimensions, setNewSpaceDimensions] = useState('50x50');

  useEffect(() => {
    loadSpaces();
  }, []);

  const loadSpaces = async () => {
    try {
      setLoading(true);
      const response = await spaceAPI.getAllSpaces();
      setSpaces(response.spaces || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load spaces');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await spaceAPI.createSpace(newSpaceName, newSpaceDimensions);
      setShowCreateModal(false);
      setNewSpaceName('');
      setNewSpaceDimensions('50x50');
      loadSpaces();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create space');
    }
  };

  if (loading) {
    return (
      <div className="space-selector-container">
        <div className="loading">Loading spaces...</div>
      </div>
    );
  }

  return (
    <div className="space-selector-container">
      <div className="space-selector-card">
        <h1>Select a Space</h1>
        
        {error && <div className="error-message">{error}</div>}

        <div className="spaces-grid">
          {spaces.map((space) => (
            <div
              key={space.id}
              className="space-card"
              onClick={() => onSelectSpace(space.id)}
            >
              <div className="space-thumbnail">
                {space.thumbnail ? (
                  <img src={space.thumbnail} alt={space.name} />
                ) : (
                  <div className="space-placeholder">🌍</div>
                )}
              </div>
              <div className="space-info">
                <h3>{space.name}</h3>
                <p className="space-dimensions">{space.dimensions}</p>
                <p className="space-creator">By {space.creator}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          className="create-space-btn"
          onClick={() => setShowCreateModal(true)}
        >
          + Create New Space
        </button>

        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Create New Space</h2>
              <form onSubmit={handleCreateSpace}>
                <div className="form-group">
                  <label>Space Name</label>
                  <input
                    type="text"
                    value={newSpaceName}
                    onChange={(e) => setNewSpaceName(e.target.value)}
                    placeholder="My Awesome Space"
                    required
                    minLength={3}
                  />
                </div>

                <div className="form-group">
                  <label>Dimensions</label>
                  <select
                    value={newSpaceDimensions}
                    onChange={(e) => setNewSpaceDimensions(e.target.value)}
                  >
                    <option value="25x25">Small (25x25)</option>
                    <option value="50x50">Medium (50x50)</option>
                    <option value="100x100">Large (100x100)</option>
                  </select>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn">
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};