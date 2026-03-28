/**
 * Not Found Page (404)
 * Shown when route doesn't exist
 */
import { useNavigate } from 'react-router-dom';
import './ErrorPages.css';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="error-container">
      <div className="error-content">
        <h1 className="error-code">404</h1>
        <h2 className="error-title">Page Not Found</h2>
        <p className="error-message">
          The page you're looking for doesn't exist or has been moved.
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

export default NotFound;
