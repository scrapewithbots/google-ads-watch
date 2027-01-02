import React from 'react';

import { useUi, IMenu } from '../Contexts/UiContext';
import './MenuItem.scss';

interface IMenuItem {
    text: IMenu;
    icon: React.ReactNode;
}

export const MenuItem = ({ icon, text }: IMenuItem) => {
    const { currentMenu, setCurrentMenu } = useUi();
    const active = currentMenu === text;

    return (
        <li
            className={`menu-container${active ? ' active' : ''}`}
            onClick={() => setCurrentMenu(text)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setCurrentMenu(text);
                }
            }}
            aria-current={active ? 'page' : undefined}
        >
            <span className="menu-icon">{icon}</span>
            <span className="text-placeholder">{text}</span>
        </li>
    );
};

export default MenuItem;
