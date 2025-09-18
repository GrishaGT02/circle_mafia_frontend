import React from "react";
import { useNavigate } from "react-router-dom";
import Background from "../../ui/Background";
import Header from "../../ui/Header";
import Footer from "../../ui/Footer";
import WhiteButton from "../../ui/WhiteButton";

// Условия использования: общий стиль контентных страниц.
// Навигация: Footer -> <Link to="/terms" /> (SPA).
const TermsPage: React.FC = () => {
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
          
          <h1 className="font-bebas text-5xl text-red-500 mb-6">Terms of Use</h1>
          <section className="font-montserrat text-white leading-7 space-y-4">
            <p>
              By accessing or using Circle Mafia, you agree to comply with these Terms of Use. Please read them carefully.
            </p>
            <p>
              We may update these terms from time to time. Continued use constitutes acceptance of the updated terms.
            </p>
          </section>
          <section className="font-montserrat text-white leading-7 mt-8">
            <h2 className="font-bebas text-2xl text-red-500 mb-2">Acceptable Use</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>No cheating, exploits, or abusive behavior</li>
              <li>Respect other players and the community</li>
              <li>Follow applicable laws and regulations</li>
            </ul>
          </section>
        </main>
        <Footer noUsers />
      </div>
    </Background>
  );
};

export default TermsPage;
