import React from 'react';
import Navbar from '../components/layout/Navbar';
import FlashcardDeck from '../components/flashcards/FlashcardDeck';

const FlashcardsPage = () => {
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Navbar backTo="/" label="RETURN TO MAIN SYSTEM" />
      <FlashcardDeck />
    </div>
  );
};

export default FlashcardsPage;
