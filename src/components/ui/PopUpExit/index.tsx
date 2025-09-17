import type React from "react";
import PopUpWrapper from "../PopUpWrapper";
import RedButton from "../RedButton";
import type { WSClient } from "../../../services/wsClient";
import { useNavigate } from "react-router-dom";

interface IPopUpExit {
  wsc: WSClient;
  onClose: () => void;
}

const PopUpExit: React.FC<IPopUpExit> = ({ wsc, onClose }) => {
  const navigate = useNavigate()
  return (
    <PopUpWrapper onClose={onClose}>
      <div className="flex flex-col items-center gap-5">
        <span className="font-montserrat text-red-400 font-bold text-sm text-center">
          ARE YOU SURE YOU WANT <br />
          TO LEAVE THE MATCH?
        </span>
        <span className="font-montserrat text-gray-100 text-xs text-center">
          You will lose 50% of your reward. This action <br />
          cannot be undone
        </span>
        <div className="w-full flex flex-col">
          <div className="w-full flex justify-between px-5 py-2">
            <span className="font-montserrat text-gray-100 text-xs text-center">
              Earned
            </span>
            <span className="font-montserrat text-white font-bold text-xs text-center">
              600
            </span>
          </div>
          <div className="w-full flex justify-between px-5 py-2">
            <span className="font-montserrat text-gray-100 text-xs text-center">
              Penalty for leaving early
            </span>
            <span className="font-montserrat text-gray-50 font-bold text-xs text-center">
              -300
            </span>
          </div>
          <div className="w-full flex justify-between px-5 py-2 bg-red-950 opacity-95">
            <span className="font-montserrat text-red-400 font-bold text-xs text-center">
              Final reward
            </span>
            <span className="font-montserrat text-red-400 font-bold text-xs text-center">
              300
            </span>
          </div>
        </div>
        <RedButton onClick={onClose}>Cancel</RedButton>
        <button className="cursor-pointer"
          onClick={() => {
            wsc.exitGame("early")
            wsc.disconnect()
            navigate("/home")
          }}
        >
          <span className="font-montserrat text-red-600 text-xs text-center">
            Leave match
          </span>
        </button>
      </div>
    </PopUpWrapper>
  )
}

export default PopUpExit 
