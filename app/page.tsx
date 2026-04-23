"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Play, User, Sparkles } from "lucide-react";
import Image from "next/image";
import BrickBreaker from "./components/BrickBreaker";

export default function Home() {
  const [username, setUsername] = useState("");
  const [isStarted, setIsStarted] = useState(false);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setIsStarted(true);
  };

  if (isStarted) {
    return <BrickBreaker username={username} onQuit={() => setIsStarted(false)} />;
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center relative overflow-hidden font-sans p-6">
    {/* Creator Info */}
    <div className="absolute top-6 left-0 right-0 z-20 text-center pointer-events-none">
      <p className="text-neutral-400 text-sm font-medium tracking-widest drop-shadow-sm">
        CREATED BY <span className="text-cyan-400 font-bold ml-1">디자인학부 202001963 이현</span>
      </p>
    </div>

      {/* Background Ambient Effects */}
      <div className="absolute top-1/4 left-1/4 w-[30rem] h-[30rem] bg-cyan-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[30rem] h-[30rem] bg-indigo-500/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 flex flex-col items-center w-full max-w-4xl"
      >
        {/* Title Section */}
        <div className="text-center mb-8 md:mb-16">
          <motion.div
            initial={{ scale: 0.8, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.2 }}
            className="flex justify-center mb-4 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]"
          >
            <Sparkles size={48} strokeWidth={1.5} />
          </motion.div>
          <h1 className="text-5xl md:text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-400 mb-2 drop-shadow-sm">
            BRICK BREAKER
          </h1>
          <p className="text-neutral-400 font-medium tracking-wide">
            새로운 레트로 아케이드에 오신 것을 환영합니다!
          </p>
        </div>

        {/* Mascot and Speech Bubble Layout */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10 w-full relative">
          
          {/* Mascot Character */}
          <motion.div
            animate={{ y: [0, -15, 0] }}
            transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
            className="relative w-48 h-48 md:w-64 md:h-64 flex-shrink-0 bg-white/5 rounded-full p-4 flex items-center justify-center border border-white/10 shadow-[0_0_40px_rgba(255,255,255,0.05)]"
          >
            <Image 
              src="/mascot.jpg" 
              alt="Mascot Character" 
              width={220} 
              height={220}
              className="object-contain drop-shadow-2xl"
              priority
            />
          </motion.div>

          {/* Speech Bubble containing Inputs */}
          <motion.div
             initial={{ scale: 0.8, opacity: 0, x: -20 }}
             animate={{ scale: 1, opacity: 1, x: 0 }}
             transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.4 }}
             className="relative bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-[2rem] shadow-2xl w-full max-w-sm"
          >
            {/* Speech bubble tail (Desktop: points left, Mobile: points up) */}
            <div className="hidden md:block absolute top-1/2 -left-3 -translate-y-1/2 w-6 h-6 bg-neutral-900 border-l border-b border-white/20 transform rotate-45"></div>
            <div className="md:hidden absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-neutral-900 border-t border-l border-white/20 transform rotate-45"></div>

            {/* Content inside speech bubble */}
            <form onSubmit={handleStart} className="space-y-6 relative z-10">
              <div className="text-center mb-4">
                <p className="text-lg font-bold text-white mb-1">안녕! 게임을 하러 왔어?</p>
                <p className="text-sm text-neutral-400">이름을 알려주면 시작할 수 있어!</p>
              </div>

              <div className="space-y-2">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-neutral-400 group-focus-within:text-cyan-400 transition-colors duration-300">
                    <User size={18} />
                  </div>
                  <input
                    type="text"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="block w-full pl-11 pr-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all duration-300"
                    placeholder="이름 입력하기"
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={!username.trim()}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-400 hover:to-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 px-6 rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] transition-all duration-300"
              >
                <Play size={20} fill="currentColor" />
                <span className="text-lg">게임 시작!</span>
              </motion.button>
            </form>
          </motion.div>

        </div>
      </motion.div>
      
      {/* Decorative Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_20%,transparent_100%)] pointer-events-none -z-10" />
    </div>
  );
}
