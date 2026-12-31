import * as React from 'react';
import './app.css';
import { clsx } from 'clsx';

type Grid = number[];

const makeGrid = (): Grid => Array.from(new Array(100), () => 0);

const rawLoadedGrid = localStorage.getItem('numbers_game_grid');
let initialGrid: Grid = makeGrid();
if (rawLoadedGrid != null) {
	try {
		const loadedGrid = JSON.parse(rawLoadedGrid) as Grid;
		for (let i = 0; i < 100; ++i) {
			initialGrid[i] = loadedGrid[i];
		}
	} catch (ex) {
		console.error('Failed to load localstorage', ex);
	}
}

export const App = () => {
	const [grid, setGrid] = React.useState<Grid>(initialGrid);

	const onClickTile = (event: React.MouseEvent<HTMLDivElement>) => {
		event.preventDefault();
		const number = Number(event.currentTarget.dataset.number);
		const { button } = event;

		setGrid((grid) => {
			const newGrid = [...grid];
			if (button === 0) {
				newGrid[number] ^= 0x1;
			} else if (button === 2) {
				newGrid[number] ^= 0x2;
			}
			localStorage.setItem('numbers_game_grid', JSON.stringify(newGrid));
			return newGrid;
		});
	};

	const onClear = () => {
		const newGrid = makeGrid();
		setGrid(newGrid);
		localStorage.setItem('numbers_game_grid', JSON.stringify(newGrid));
	};

	return (
		<div className="layout">
			<div className="numbers-grid">
				{grid.map((state, number) => (
					<div
						className={clsx(
							'tile',
							state & 0x1 && 'marked',
							(state >> 1) & 0x1 && 'alt',
							'scaled',
						)}
						onClick={onClickTile}
						onContextMenu={onClickTile}
						data-number={number}
						key={number}
					>
						<span>{number}</span>
					</div>
				))}
			</div>
			<div className="bottom-bar">
				<div className="tile fixed" onClick={onClear}>
					<span>Clear</span>
				</div>
			</div>
		</div>
	);
};
