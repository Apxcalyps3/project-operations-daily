import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoMain from '../../assets/logo-main.png';
import FormulaTicker from '../common/FormulaTicker';
import { getActiveOngoingQuiz, ACTIVE_QUIZ_EVENT } from '../../services/quiz/quizSessionStore';

const Header = () => {
  const location = useLocation();
  const isFlashcards = location.pathname.startsWith('/flashcards');
  const [hasOngoingQuiz, setHasOngoingQuiz] = useState(() => Boolean(getActiveOngoingQuiz()));

  useEffect(() => {
    const sync = () => setHasOngoingQuiz(Boolean(getActiveOngoingQuiz()));
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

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
      {!isFlashcards && !hasOngoingQuiz && <FormulaTicker />}
    </header>
  );
};

export default Header;
