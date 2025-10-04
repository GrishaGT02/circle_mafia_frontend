/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState } from "react";
import UserService from "../services/users";
import type { IRoom } from "../services/wsClient";

interface IUserProvider {
  children: React.ReactElement | React.ReactNode
}

export interface IUserData {
  user_id: string;
  username: string;
  wallet_address: string;
  balance?: number;
}

export interface IPlayer {
  username: string;
  user_id: string;
}

export interface IWSData {
  isAuth: boolean;
  currentRoom: string | null;
  players: IPlayer[];
  roomData: IRoom | null;
  time_to_start: number | null;
}

export interface IGameData {
  boost: number
  shield: number
  teleport: number
  availableForUse: number
}

export interface IUserContextValue {
  isAuth: boolean;
  setIsAuth: React.Dispatch<React.SetStateAction<boolean>>;
  userData: IUserData;
  setUserData: React.Dispatch<React.SetStateAction<IUserData>>;
  accessToken: string;
  setAccessToken: React.Dispatch<React.SetStateAction<string>>;
  wsData: IWSData;
  setwsData: React.Dispatch<React.SetStateAction<IWSData>>;
  gameData: IGameData;
  setGameData: React.Dispatch<React.SetStateAction<IGameData>>;
}

export const UserContext = createContext<IUserContextValue | undefined>(undefined);

const UserProvider: React.FC<IUserProvider> = ({ children }) => {
  const [isAuth, setIsAuth] = useState(false);
  const [userData, setUserData] = useState<IUserData>({ user_id: "", username: "", wallet_address: "" })
  const [wsData, setwsData] = useState<IWSData>({
    isAuth: false,
    currentRoom: null,
    players: [],
    roomData: null,
    time_to_start: null,
  })
  const [gameData, setGameData] = useState<IGameData>({ boost: 0, shield: 0, teleport: 0, availableForUse: 5 })

  const [accessToken, setAccessToken] = useState<string>("")

  React.useEffect(() => {
    const accessToken: string | null = localStorage.getItem("accessToken")
    if (accessToken) {
      setIsAuth(true)
      setAccessToken(accessToken)
      UserService.getMe().then((userProfile) => {
        console.log({ userProfile })
        setUserData({
          user_id: userProfile.user_id ?? "",
          username: userProfile.username ?? "",
          wallet_address: userProfile.wallet_address ?? ""
        })
      })
    }
  }, [])

  React.useEffect(() => {
    console.log({
      isAuth,
      userData,
      accessToken
    })
  }, [
    isAuth,
    userData,
    accessToken
  ])

  const value: IUserContextValue = {
    isAuth,
    setIsAuth,
    userData,
    setUserData,
    accessToken,
    setAccessToken,
    wsData,
    setwsData,
    gameData,
    setGameData
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export default UserProvider;

export const useUserContext = () => {
  const ctx = React.useContext(UserContext);
  if (!ctx) throw new Error("UserContext is not provided");
  return ctx;
};

