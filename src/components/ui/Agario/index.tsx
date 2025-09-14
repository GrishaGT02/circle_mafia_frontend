import React, { useContext } from "react";
import type { WSClient } from "../../../services/wsClient";
import { UserContext } from "../../../context";
import GameCanvas from "../GameCanvas";
import Hud from "../Hud";


interface IAgario {
  wsc: WSClient;
}

const Agario: React.FC<IAgario> = ({ wsc }) => {
  return (
    <div className="relative w-full h-screen flex justify-center items-center">
      <GameCanvas wsc={wsc} />
      <Hud wsc={wsc} />
    </div>
  )
}

export default Agario;


