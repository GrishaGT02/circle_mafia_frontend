import React from "react";
import Background from "../../ui/Background";
import Header from "../../ui/Header";
import Footer from "../../ui/Footer";

// Контент-страница Cookie Policy в общем стиле.
// Навигация: Footer -> <Link to="/cookies" /> (SPA переход).
const CookiePolicyPage: React.FC = () => {
  return (
    <Background>
      <div className="w-full min-h-screen flex flex-col items-center">
        <Header needLogo />
        <main className="container pt-[140px] pb-20">
          <h1 className="font-bebas text-5xl text-red-500 mb-6">Cookie Policy</h1>
          <section className="font-montserrat text-white leading-7 space-y-4">
            <p>
              We use cookies to provide essential functionality, personalize content, and analyze usage. You can control cookie preferences in your browser settings.
            </p>
            <p>
              Disabling certain cookies may impact some features of the game or website.
            </p>
          </section>
          <section className="font-montserrat text-white leading-7 mt-8">
            <h2 className="font-bebas text-2xl text-red-500 mb-2">Types of Cookies</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Strictly necessary cookies</li>
              <li>Performance and analytics</li>
              <li>Functional cookies</li>
            </ul>
          </section>
        </main>
        <Footer noUsers />
      </div>
    </Background>
  );
};

export default CookiePolicyPage;
