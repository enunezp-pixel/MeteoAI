// src/components/ui/Card.jsx
import React from 'react';

// AGREGA 'export' aquí ↓
export const Card = ({ children, className = '', ...props }) => {
  return (
    <div
    className={`bg-white rounded-lg border border-gray-200 shadow-sm ${className}`}
    {...props}
    >
    {children}
    </div>
  );
};

export const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-6 ${className}`} {...props}>
    {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div className={`flex flex-col space-y-1.5 p-6 ${className}`} {...props}>
    {children}
    </div>
  );
};

export const CardTitle = ({ children, className = '', ...props }) => {
  return (
    <h3 className={`text-2xl font-semibold leading-none tracking-tight ${className}`} {...props}>
    {children}
    </h3>
  );
};

export const CardDescription = ({ children, className = '', ...props }) => {
  return (
    <p className={`text-sm text-gray-600 ${className}`} {...props}>
    {children}
    </p>
  );
};

// NO agregues export default - ya tienes export nombrado
