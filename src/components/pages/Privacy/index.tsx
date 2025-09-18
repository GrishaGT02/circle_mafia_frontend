import React from "react";
import { useNavigate } from "react-router-dom";
import Background from "../../ui/Background";
import Header from "../../ui/Header";
import Footer from "../../ui/Footer";
import WhiteButton from "../../ui/WhiteButton";

// Контент-страница в общем стиле проекта.
// Навигация: Footer -> <Link to="/privacy" /> без перезагрузки (SPA).
const PrivacyPage: React.FC = () => {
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
          
          <h1 className="font-bebas text-5xl text-red-500 mb-6">Privacy Policy</h1>
          <section className="font-montserrat text-white leading-7 space-y-4">
            <p>
              This Privacy Policy explains how we collect, use, and protect your information when using Circle Mafia. We respect your privacy and strive to process data transparently and securely.
            </p>
            <p>
              We may collect basic usage data to improve gameplay experience and service quality. For detailed inquiries, please contact our support.
            </p>
          </section>
          <section className="font-montserrat text-white leading-7 mt-8">
            <h2 className="font-bebas text-2xl text-red-500 mb-2">What We Collect</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Technical data (device, browser, approximate region)</li>
              <li>Usage events (page views, basic game interactions)</li>
              <li>Wallet-related public data (when you connect)</li>
            </ul>
          </section>
          <section className="font-montserrat text-white leading-7 mt-8">
            <h2 className="font-bebas text-2xl text-red-500 mb-2">How We Use It</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Improve performance and stability</li>
              <li>Enhance gameplay experience</li>
              <li>Detect and prevent abuse</li>
            </ul>
          </section>
        </main>
        <Footer noUsers />
      </div>
    </Background>
  );
};

export default PrivacyPage;
