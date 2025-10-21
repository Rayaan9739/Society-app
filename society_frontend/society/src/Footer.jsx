import React, { useState } from "react";

function Footer({ onClearData }) {

    return (
        <>
            <footer className="bg-gray-900 text-white body-font">
                <div className="container px-12 py-8 mx-auto">
                    <div className="flex flex-col items-center">
                <div className="w-full max-w-md px-4">
                    <h2 className="title-font font-medium tracking-widest text-sm mb-3 text-center text-amber-400">SOCIETY</h2>
                    <p className="text-gray-300 text-sm mt-2 text-center">
                        Product and Sales Management System
                    </p>
                </div>
                    </div>
                </div>
                <div className="bg-gray-800">
                    <div className="container px-5 py-4 mx-auto flex items-center justify-center">
                        <p className="text-sm text-gray-400 text-center">
                            © KARNATAKA(GOVT) POLYTECHNIC MANGLORE.
                        </p>
                    </div>
                </div>
            </footer>

        </>
    );
}

export default Footer;