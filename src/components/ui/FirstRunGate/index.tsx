import React from "react";
import { shouldShowDemo, markDemoSeen } from "../../../utils/firstRun";
import DemoGame from "../DemoGame";
import Splash from "../DemoGame/Splash";

interface FirstRunGateProps {
  children: React.ReactNode;
}

const FirstRunGate: React.FC<FirstRunGateProps> = ({ children }) => {
  // Phases: splash -> demo -> content
  const [phase, setPhase] = React.useState<"splash" | "demo" | "content">("content");

  React.useEffect(() => {
    if (shouldShowDemo()) {
      const params = new URLSearchParams(window.location.search);
      // ?skipSplash=1 для мгновенного старта демо
      if (params.get("skipSplash") === "1") {
        setPhase("demo");
      } else {
        setPhase("splash");
      }
    } else {
      setPhase("content");
    }
  }, []);

  const handleExit = () => {
    markDemoSeen();
    setPhase("content");
  };

  if (phase === "splash") return <Splash onDone={() => setPhase("demo")} />;
  if (phase === "demo") return <DemoGame onExit={handleExit} />;
  return <>{children}</>;
};

export default FirstRunGate;
