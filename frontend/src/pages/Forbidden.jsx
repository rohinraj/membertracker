/**
 * Forbidden Page (403)
 * Shown when user doesn't have permission to access a resource
 */
import { useNavigate } from 'react-router-dom';
import './ErrorPages.css';

const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-code">403</h1>
        <h2 className="error-title">Access Forbidden</h2>
        <p className="error-message">
          You don't have permission to access this resource.
        </p>
        <div className="error-actions">
          <button onClick={() => navigate(-1)} className="error-button secondary">
            Go Back
          </button>
          <button onClick={() => navigate('/dashboard')} className="error-button primary">
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default Forbidden;
