import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function CustomDropdown({ value, onChange, options, icon: Icon, label }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 pl-4 pr-3 py-3 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-slate-900/10 focus:border-slate-900 outline-none text-sm bg-white min-w-[160px] cursor-pointer font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-all group"
      >
        <Icon className="w-4 h-4 text-slate-600 group-hover:text-slate-900 transition-colors" />
        <span className="flex-1 text-left">{selectedOption?.label}</span>
        <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 left-0 min-w-full w-max bg-white border-2 border-gray-200 rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-4 px-4 py-3 text-sm font-medium transition-all text-left ${
                value === option.value
                  ? 'bg-slate-900 text-white'
                  : 'text-gray-700 hover:bg-slate-50'
              }`}
            >
              <span className="whitespace-nowrap">{option.label}</span>
              <span className="flex-shrink-0 w-4 h-4">
                {value === option.value && (
                  <Check className="w-4 h-4" />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}