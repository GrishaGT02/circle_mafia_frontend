import React from "react";

interface SkillButtonProps {
  image: string;
  label: string;
  cooldown: number;     // всего секунд
  cooldownLeft: number; // сколько осталось (например, от сервера)
  onActivate: () => void;
}

const SkillButton: React.FC<SkillButtonProps> = ({ image, label, cooldown, cooldownLeft, onActivate }) => {
  const progress = cooldownLeft > 0 ? cooldownLeft / cooldown : 0; // 1 → 0
  const angle = 360 * progress;

  return (
    <button
      onClick={() => {
        // if (cooldownLeft > 0) return;
        onActivate();
      }}
      className={`
        relative w-12 h-12 rounded-lg border border-red-400 
        bg-black bg-cover bg-no-repeat cursor-pointer hover:border-red-500
        disabled:cursor-not-allowed
      `}
      style={{ backgroundImage: `url(${image})` }}
    >
      {/* Заливка кулдауна #ff6467 */}
      {cooldownLeft > 0 && (
        <div
          className="absolute inset-0 rounded-lg"
          style={{
            background: `conic-gradient(#ff6467 ${angle}deg, transparent 0deg)`,
          }}
        />
      )}

      {/* Маленький квадратик снизу */}
      <span className="absolute bottom-[-1px] right-[-1px] w-[17px] h-[13px] bg-red-400 text-black font-montserrat font-bold text-xs text-center rounded-xs rounded-br-lg">
        {label}
      </span>
    </button>
  );
};

export default SkillButton;

// 
// import { useState, useEffect } from "react";
// 
// interface SkillButtonProps {
//   image: string;
//   label: string;
//   cooldown: number;
//   onActivate: () => void;
// }
// 
// const SkillButton: React.FC<SkillButtonProps> = ({ image, label, cooldown, onActivate }) => {
//   const [cooldownLeft, setCooldownLeft] = useState(0);
// 
//   const handleClick = () => {
//     console.log({ cooldown })
//     if (cooldownLeft > 0) return;
//     onActivate();
//     setCooldownLeft(cooldown);
//   };
// 
//   // уменьшаем таймер
//   useEffect(() => {
//     if (cooldownLeft <= 0) return;
//     const interval = setInterval(() => {
//       setCooldownLeft(prev => Math.max(0, prev - 0.1));
//     }, 100);
//     return () => clearInterval(interval);
//   }, [cooldownLeft]);
// 
//   const progress = cooldownLeft / cooldown; // от 1 → 0
//   const angle = 360 * progress;
// 
//   return (
//     <button
//       onClick={handleClick}
//       className={`
//         relative w-12 h-12 rounded-lg border border-red-400 
//         bg-black bg-cover bg-no-repeat cursor-pointer hover:border-red-500
//         disabled:cursor-not-allowed
//       `}
//       style={{ backgroundImage: `url(${image})` }}
//     >
//       {/* Заливка кулдауна #ff6467 */}
//       {cooldownLeft > 0 && (
//         <div
//           className="absolute inset-0 rounded-lg"
//           style={{
//             background: `conic-gradient(#ff6467 ${angle}deg, transparent 0deg)`,
//           }}
//         />
//       )}
// 
//       {/* Маленький квадратик снизу */}
//       <span className="absolute bottom-[-1px] right-[-1px] w-[17px] h-[13px] bg-red-400 text-black font-montserrat font-bold text-xs text-center rounded-xs rounded-br-lg">
//         {label}
//       </span>
//     </button>
//   );
// };
// 
// export default SkillButton;
// 
// // import { useState, useEffect } from "react";
// // 
// // interface SkillButtonProps {
// //   image: string;
// //   label: string;
// //   cooldown: number;
// //   onActivate: () => void;
// // }
// // 
// // const SkillButton: React.FC<SkillButtonProps> = ({ image, label, cooldown, onActivate }) => {
// //   const [cooldownLeft, setCooldownLeft] = useState(0);
// // 
// //   const handleClick = () => {
// //     if (cooldownLeft > 0) return;
// //     onActivate();
// //     setCooldownLeft(cooldown);
// //   };
// // 
// //   // уменьшаем таймер
// //   useEffect(() => {
// //     if (cooldownLeft <= 0) return;
// //     const interval = setInterval(() => {
// //       setCooldownLeft(prev => Math.max(0, prev - 0.1));
// //     }, 100);
// //     return () => clearInterval(interval);
// //   }, [cooldownLeft]);
// // 
// //   const progress = cooldownLeft / cooldown; // 1 → 0
// //   const angle = 360 * progress;
// // 
// //   return (
// //     <button
// //       onClick={handleClick}
// //       className="relative w-12 h-12 rounded-lg border border-red-400 bg-black bg-cover bg-no-repeat cursor-pointer hover:border-red-500"
// //       style={{ backgroundImage: `url(${image})` }}
// //     >
// //       {/* Круговой overlay */}
// //       {cooldownLeft > 0 && (
// //         <div
// //           className="absolute inset-0 rounded-lg"
// //           style={{
// //             background: `conic-gradient(rgba(0,0,0,0.6) ${angle}deg, transparent 0deg)`,
// //           }}
// //         />
// //       )}
// // 
// //       {/* Маленький квадратик снизу */}
// //       <span className="absolute bottom-[-1px] right-[-1px] w-[17px] h-[13px] bg-red-400 text-black font-montserrat font-bold text-xs text-center rounded-xs rounded-br-lg">
// //         {label}
// //       </span>
// //     </button>
// //   );
// // };
// // 
// // export default SkillButton;
