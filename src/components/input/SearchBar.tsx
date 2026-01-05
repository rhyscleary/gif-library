import './SearchBar.css';
import { Search } from "lucide-react";

interface SearchBarProps {
    value: string;
    onChange: (value: string) => void;
    onSearch: () => void;
    placeholder?: string;
}

export function SearchBar({ value, onChange, onSearch, placeholder = "Enter search..."}: SearchBarProps) {
    return (
        <div className="search-bar">
            <input 
                type="search" 
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        onSearch();
                    }
                }}
            />
            <button onClick={onSearch}>
                <Search />
            </button>
        </div>
    );
}