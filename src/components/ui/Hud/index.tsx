import React from "react";
import type { WSClient } from "../../../services/wsClient";
import { useUserContext } from "../../../context";
import AvatarPNG from "../../../assets/avatar.png"
import Spell1PNG from "../../../assets/spell1.png"
import Spell2PNG from "../../../assets/spell2.png"
import { apiURL } from "../../../constans";
import UserService from "../../../services/users";
import { formatTime } from "../../../game/Scripts";
import SkillButton from "../SkillButton";
import PopUpExit from "../PopUpExit";
import FinishOverlay from "./FinishOverlay";
import { useNavigate } from "react-router-dom";


interface IHud {
  wsc: WSClient;
}

const Hud: React.FC<IHud> = ({ wsc }) => {
  const { userData, gameData, setGameData } = useUserContext();
  const navigate = useNavigate();
  const [avatarLink, setAvatarLink] = React.useState<string | null>(null)
  type LeaderboardItem = { username: string; player_id: string; rank: number; mass: number };
  const [leaderboard, setLeaderboard] = React.useState<LeaderboardItem[]>([])
  const [gameTime, setGameTime] = React.useState<string>("00:00")
  const [mass, setMass] = React.useState<number>(0)
  const [rank, setRank] = React.useState<number>(0)
  const [needExit, setNeedExit] = React.useState<boolean>(false)
  const [needFinished, setNeedFinished] = React.useState<boolean>(false)
  const [results, setResults] = React.useState<unknown>(null)

  React.useEffect(() => {
    (async () => {
      const { avatar_url } = await UserService.getAvatarInfo()
      setAvatarLink(`${apiURL}${avatar_url}`)
    })()

    const isLeaderboardPayload = (data: unknown): data is { current_players: LeaderboardItem[]; game_time: number } => {
      if (typeof data !== 'object' || data === null) return false;
      const d = data as { current_players?: unknown; game_time?: unknown };
      return Array.isArray(d.current_players) && typeof d.game_time === 'number';
    };

    const leaderboardHandler = (data: unknown) => {
      if (!isLeaderboardPayload(data)) return;
      setLeaderboard(data.current_players)
      setGameTime(formatTime(data.game_time))

      const me = data.current_players.find((p: LeaderboardItem) => p.player_id === userData.user_id)
      if (me) {
        setRank(me.rank)
        setMass(me.mass)
      }
    };
    const leaderboardErrorHandler = (data: unknown) => { console.log(data) };
    const skillActivatedHandler = (data: unknown) => { console.log(data) };
    const skillErrorHandler = (data: unknown) => { console.log(data) };
    const finishedHandler = (data: unknown) => {
      console.log("finished", data);
      setNeedFinished(true);
      wsc.getGameResult();
    };
    const phaseChangedHandler = () => { console.log("phase_changed") };
    const gameResultsHandler = (data: unknown) => {
      console.log("game_results", data);
      setResults(data);
    };

    wsc.onLeaderboard(leaderboardHandler)
    wsc.onLeaderboardError(leaderboardErrorHandler)
    wsc.onSkillActivated(skillActivatedHandler)
    wsc.onSkillError(skillErrorHandler)
    wsc.onFinished(finishedHandler)
  wsc.onPhaseChanged(phaseChangedHandler)
  wsc.onGameResult(gameResultsHandler)

    const leaderboardInterval = setInterval(() => {
      wsc.getLeaderboard()
    }, 1000)

    return () => {
      clearInterval(leaderboardInterval);
      const sock = wsc.raw;
      sock.off("leaderboard", leaderboardHandler);
      sock.off("leaderboard_error", leaderboardErrorHandler);
      sock.off("skill_activated", skillActivatedHandler);
      sock.off("skill_error", skillErrorHandler);
      sock.off("finished", finishedHandler);
      sock.off("phase_changed", phaseChangedHandler);
      sock.off("game_results", gameResultsHandler);
    };
  }, [userData.user_id, wsc])


  return (
    <div className="absolute top-0 left-0 w-full h-screen">
      <div className="absolute top-10 left-10 z-20 ">
        <div className="flex flex-col gap-5 items-start">
          <div className="border border-gray-200 rounded-lg p-3 flex gap-3 items-start">
            <div className="rounded-[50%] bg-cover bg-no-repeat w-12 h-12"
              style={
                avatarLink
                  ? { backgroundImage: `url(${avatarLink})` }
                  : { backgroundImage: `url(${AvatarPNG})` }
              }
            ></div>
            <div className="flex flex-col gap-0.5 items-start ">
              <span className="font-montserrat font-bold text-lg text-red-400">
                {userData.username}
              </span>
              <div className="flex justify-between items-center w-full">
                <span className="font-montserrat font-bold text-sm text-gray-100">
                  Rank
                </span>
                <span className="font-montserrat font-bold text-sm text-white">
                  {rank}
                </span>
              </div>
              <div className="flex justify-between items-center w-full">
                <span className="font-montserrat font-bold text-sm text-gray-100">
                  Score
                </span>
                <span className="font-montserrat font-bold text-sm text-white">
                  {mass.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <button className="rounded-lg w-6 h-6 bg-white cursor-pointer flex items-center justify-center"
            onClick={() => setNeedExit(true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6.54401 9.53165C6.83763 9.23949 6.83881 8.76462 6.54665 8.47099C6.25449 8.17737 5.77962 8.17619 5.48599 8.46835L6.54401 9.53165ZM2.47099 11.4683C2.17737 11.7605 2.17619 12.2354 2.46835 12.529C2.76051 12.8226 3.23538 12.8238 3.52901 12.5317L2.47099 11.4683ZM3.52901 11.4683C3.23538 11.1762 2.76051 11.1774 2.46835 11.471C2.17619 11.7646 2.17737 12.2395 2.47099 12.5317L3.52901 11.4683ZM5.48599 15.5317C5.77962 15.8238 6.25449 15.8226 6.54665 15.529C6.83881 15.2354 6.83763 14.7605 6.54401 14.4683L5.48599 15.5317ZM3 11.25C2.58579 11.25 2.25 11.5858 2.25 12C2.25 12.4142 2.58579 12.75 3 12.75V11.25ZM17 12.75C17.4142 12.75 17.75 12.4142 17.75 12C17.75 11.5858 17.4142 11.25 17 11.25V12.75ZM5.48599 8.46835L2.47099 11.4683L3.52901 12.5317L6.54401 9.53165L5.48599 8.46835ZM2.47099 12.5317L5.48599 15.5317L6.54401 14.4683L3.52901 11.4683L2.47099 12.5317ZM3 12.75L17 12.75V11.25L3 11.25V12.75Z" fill="#0A0A0A" />
              <path d="M9 15C9 17.2091 10.7909 19 13 19H17C19.2091 19 21 17.2091 21 15V9C21 6.79086 19.2091 5 17 5H13C10.7909 5 9 6.79086 9 9" stroke="#0A0A0A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

        </div>
      </div>

      <div className="absolute top-0 left-0 z-20 w-full h-0 overflow-visible
        flex justify-center">
        <div className="flex flex-col gap-1 mt-10 items-center">
          <span className="font-montserrat font-bold text-sm text-gray-100">
            Round ends in
          </span>
          <span className="font-montserrat font-bold text-xl text-white">
            {gameTime}
          </span>
        </div>
      </div>

      <div className="absolute top-10 right-10 z-20">
        <div className="flex flex-col gap-5 items-start">
          <div className="border border-gray-200 rounded-lg p-4 flex flex-col gap-4 items-start">

            <div className="flex justify-center w-full">
              <span className="font-montserrat font-bold text-lg text-red-400">
                LEADERBOARD
              </span>
            </div>

            <div className="flex flex-col min-w-[160px] gap-3 items-start">

              {leaderboard && leaderboard.map((player: LeaderboardItem, index: number) => {
                return (
                  <div key={`${player.player_id}-${index}`} className="w-full flex items-center gap-2">
                    <span className="font-montserrat font-bold text-sm text-gray-100">{index + 1}.</span>
                    <div className="rounded-[50%] bg-cover bg-no-repeat w-5 h-5"
                      style={{ backgroundImage: `url(${AvatarPNG})` }}
                    ></div>
                    <span className="font-montserrat font-bold text-sm text-white">
                      {player?.username}
                    </span>
                  </div>
                )
              })}

            </div>


          </div>
        </div>
      </div>

      <div className="absolute bottom-10 right-10 z-20">
        <div className="flex gap-3 items-center">
          <SkillButton
            image={Spell1PNG}
            label="T"
            cooldownLeft={gameData.teleport}
            cooldown={60}
            onActivate={() => {
              console.log("teleport")
              wsc.activateSkill("teleport")
              setGameData(prev => ({
                ...prev,
                availableForUse: prev.availableForUse - 1
              }))
            }}
          />
          <SkillButton
            image={Spell2PNG}
            label="B"
            cooldownLeft={gameData.boost}
            cooldown={15}
            onActivate={() => {
              console.log("boost")
              wsc.activateSkill("boost")
              setGameData(prev => ({
                ...prev,
                availableForUse: prev.availableForUse - 1
              }))
            }}
          />
          <SkillButton
            image={Spell2PNG}
            label="S"
            cooldownLeft={gameData.shield}
            cooldown={30}
            onActivate={() => {
              console.log("shield")
              wsc.activateSkill("shield")
              setGameData(prev => ({
                ...prev,
                availableForUse: prev.availableForUse - 1
              }))
            }}
          />

          <span className="font-montserrat text-red-400 text-lg font-bold">
            {gameData.availableForUse}
          </span>
        </div>
      </div>

      {needExit && <PopUpExit wsc={wsc} onClose={() => setNeedExit(false)} />}
      {needFinished && (
        <FinishOverlay
          results={results}
          onClose={() => {
            setNeedFinished(false);
            navigate("/", { replace: true });
          }}
        />
      )}
    </div>
  )
}

export default Hud;


