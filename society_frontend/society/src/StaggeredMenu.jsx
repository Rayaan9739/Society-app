import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useNavigate, useLocation } from "react-router-dom";

const StaggeredMenu = ({
  items = [
    { label: "Dashboard", path: "/" },
    { label: "Home", path: "/home" },
    { label: "Stocks", path: "/stocks" },
    { label: "Sales", path: "/sales" },
  ],
  displayItemNumbering = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const menuRef = useRef(null);
  const overlayRef = useRef(null);
  const buttonRef = useRef(null);
  const itemRefs = useRef([]);

  // GSAP animations - Changed to left side
  useLayoutEffect(() => {
    if (!menuRef.current) return;

    const ctx = gsap.context(() => {
      // Initial state - menu hidden on LEFT side
      gsap.set(menuRef.current, { x: "-100%", opacity: 0 });
      gsap.set(overlayRef.current, { opacity: 0 });
      gsap.set(itemRefs.current, { y: 50, opacity: 0 });
    });

    return () => ctx.revert();
  }, []);

  const openMenu = useCallback(() => {
    const tl = gsap.timeline();

    // Show overlay
    tl.to(overlayRef.current, {
      opacity: 1,
      duration: 0.3,
      ease: "power2.out",
    });

    // Slide in menu from LEFT
    tl.to(
      menuRef.current,
      {
        x: "0%",
        opacity: 1,
        duration: 0.5,
        ease: "power3.out",
      },
      "-=0.2"
    );

    // Stagger animation for menu items
    tl.to(
      itemRefs.current,
      {
        y: 0,
        opacity: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: "power3.out",
      },
      "-=0.3"
    );

    setIsOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    const tl = gsap.timeline();

    // Hide menu items
    tl.to(itemRefs.current, {
      y: 50,
      opacity: 0,
      duration: 0.3,
      stagger: 0.05,
      ease: "power3.in",
    });

    // Slide out menu to LEFT
    tl.to(
      menuRef.current,
      {
        x: "-100%",
        opacity: 0,
        duration: 0.4,
        ease: "power3.in",
      },
      "-=0.2"
    );

    // Hide overlay
    tl.to(overlayRef.current, {
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
    });

    tl.eventCallback("onComplete", () => setIsOpen(false));
  }, []);

  const handleItemClick = (path) => {
    closeMenu();
    setTimeout(() => navigate(path), 400);
  };

  const toggleMenu = () => {
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  return (
    <div className="relative">
      {/* Menu Button */}
      <button
        ref={buttonRef}
        onClick={toggleMenu}
        className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-medium px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105"
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        <div className="flex flex-col gap-1 w-5">
          <span
            className={`w-full h-0.5 bg-black transition-all duration-300 ${
              isOpen ? "rotate-45 translate-y-1.5" : ""
            }`}
          ></span>
          <span
            className={`w-full h-0.5 bg-black transition-all duration-300 ${
              isOpen ? "opacity-0" : "opacity-100"
            }`}
          ></span>
          <span
            className={`w-full h-0.5 bg-black transition-all duration-300 ${
              isOpen ? "-rotate-45 -translate-y-1.5" : ""
            }`}
          ></span>
        </div>
        <span className="text-sm font-bold">MENU</span>
      </button>

      {/* Overlay */}
      <div
        ref={overlayRef}
        className="fixed inset-0 bg-black bg-opacity-50 z-40 pointer-events-none opacity-0"
        onClick={closeMenu}
      />

      {/* Animated Menu Panel - NOW ON LEFT SIDE */}
      <div
        ref={menuRef}
        className="fixed top-0 left-0 h-full w-80 bg-gradient-to-b from-amber-50 to-white z-50 shadow-2xl border-r border-amber-200 transform -translate-x-full"
      >
        {/* Menu Header */}
        <div className="p-6 border-b border-amber-200 bg-amber-100">
          <h2 className="text-2xl font-bold text-amber-900">Menu</h2>
        </div>

        {/* Menu Items */}
        <nav className="p-6 space-y-1">
          {items.map((item, index) => (
            <button
              key={item.path}
              ref={(el) => (itemRefs.current[index] = el)}
              onClick={() => handleItemClick(item.path)}
              className={`w-full text-left p-4 rounded-xl transition-all duration-300 transform hover:scale-102 hover:shadow-lg ${
                location.pathname === item.path
                  ? "bg-amber-500 text-white shadow-lg"
                  : "bg-white text-amber-900 hover:bg-amber-100"
              }`}
            >
              <div className="flex items-center gap-4">
                {displayItemNumbering && (
                  <span
                    className={`text-lg font-mono font-bold ${
                      location.pathname === item.path
                        ? "text-white"
                        : "text-amber-500"
                    }`}
                  >
                    {(index + 1).toString().padStart(2, "0")}
                  </span>
                )}
                <div className="flex-1 text-left">
                  <span className="block text-lg font-semibold">
                    {item.label}
                  </span>
                  <span className="block text-sm opacity-75 mt-1">
                    {item.path === "/" && "Analytics and insights"}
                    {item.path === "/home" && "Main dashboard page"}
                    {item.path === "/stocks" && "Manage product inventory"}
                    {item.path === "/sales" && "View sales reports"}
                  </span>
                </div>
                <svg
                  className="w-5 h-5 opacity-60"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </button>
          ))}
        </nav>

        {/* Menu Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-amber-50 border-t border-amber-200">
          <div className="text-center">
            <p className="text-amber-700 text-sm">SOCIETY Management System</p>
            <p className="text-amber-600 text-xs mt-1">v1.0.0</p>
          </div>
        </div>
      </div>

      {/* Close when clicking outside */}
      {isOpen && <div className="fixed inset-0 z-30" onClick={closeMenu} />}
    </div>
  );
};

export default StaggeredMenu;