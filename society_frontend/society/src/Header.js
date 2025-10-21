import React from "react";
import { useLocation } from "react-router-dom";
import StaggeredMenu from "./StaggeredMenu";

function Header({ totals, backendConnected }) {
  const location = useLocation();

  return (
    <header className="bg-gray-900 text-white body-font shadow-lg relative z-50">
      <div className="container mx-auto flex flex-wrap p-5 flex-col md:flex-row items-center justify-between">
        <div className="flex items-center">
          <StaggeredMenu />
          <div className="flex items-center ml-4">
            <img
              src="/image/Symbol.png"
              alt="Logo"
              className="w-10 h-10 p-1 rounded-full bg-amber-500"
            />
            <span className="ml-3 text-xl font-bold text-white">SOCIETY</span>
          </div>
        </div>

        {/* Real-time Totals Display */}
        <div className="flex items-center space-x-4 mt-4 md:mt-0">
          <div className="text-sm">
            <span className="text-green-400">UPI: ₹{totals.UPI}</span>
            <span className="mx-2">|</span>
            <span className="text-yellow-400">CASH: ₹{totals.CASH}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;