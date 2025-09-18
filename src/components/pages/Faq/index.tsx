import React from "react";
import { useNavigate } from "react-router-dom";
import Background from "../../ui/Background";
import Header from "../../ui/Header";
import Footer from "../../ui/Footer";
import WhiteButton from "../../ui/WhiteButton";

// Страница FAQ в общем стиле.
// Навигация: Footer -> <Link to="/faq" /> (SPA).
const FAQPage: React.FC = () => {
  const navigate = useNavigate();

  /**
   * Обработчик возврата на предыдущую страницу
   * Использует history API для корректного возврата в SPA
   */
  const handleGoBack = () => {
    navigate(-1);
  };

  return (
    <Background>
      <div className="w-full min-h-screen flex flex-col items-center">
        <Header needLogo />
        <main className="container pt-[140px] pb-20">
          {/* Кнопка возврата - улучшенный UX для навигации */}
          <div className="mb-6">
            <WhiteButton onClick={handleGoBack}>
              ← Back
            </WhiteButton>
          </div>
          
          <h1 className="font-bebas text-5xl text-red-500 mb-6">FAQ</h1>
          <section className="font-montserrat text-white leading-7 space-y-4">
            <h2 className="font-bebas text-2xl text-red-500">Getting Started</h2>
            <p>Open the app, connect your wallet, join a room, and press Start when available.</p>
          </section>
          <section className="font-montserrat text-white leading-7 mt-8 space-y-2">
            <h2 className="font-bebas text-2xl text-red-500">Wallets</h2>
            <p>Common wallets like TronLink, Phantom, and others. On mobile, we use deeplinks when available.</p>
          </section>
        </main>
        <Footer noUsers />
      </div>
    </Background>
  );
};

export default FAQPage;
