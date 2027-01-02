import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoMain from '../../assets/logo-main.png';
import FormulaTicker from '../common/FormulaTicker';

const Header = () => {
  const location = useLocation();
  const isFlashcards = location.pathname.startsWith('/flashcards');

  return (
    <header className={`app-header${isFlashcards ? ' app-header--compact' : ''}`}>
      <Link to="/" className="logo-link" title="Return to Home">
        <img
          src={logoMain}
          alt="Operations Daily"
          className="logo-image"
        />
        <div className="logo-meta">
          <span className="logo-subtitle">A WEBSITE FOR LEARNING OPERATIONS RESEARCH &amp; MANAGEMENT</span>
        </div>
      </Link>
      {!isFlashcards && <FormulaTicker />}
    </header>
  );
};

export default Header;
