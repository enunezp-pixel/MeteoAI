import React from 'react';

const Footer = ({ lastUpdated }) => (
    <footer className="text-center p-4 text-sm text-gray-500 mt-8">
    Última actualización: {lastUpdated}
    </footer>
);

export default Footer;
