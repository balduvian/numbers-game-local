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

const saveGrid = (grid: Grid) =>
	localStorage.setItem('numbers_game_grid', JSON.stringify(grid));

export const App = () => {
	const [grid, setGrid] = React.useState<Grid>(initialGrid);

	const toggleNumber = (
		grid: Grid,
		number: number,
		bitMask: number,
	): Grid => {
		const newGrid = [...grid];
		newGrid[number] ^= bitMask;
		saveGrid(newGrid);
		return newGrid;
	};

	const onClear = () => {
		const newGrid = makeGrid();
		setGrid(newGrid);
		saveGrid(newGrid);
	};

	type Touch = {
		timeoutId: number;
		number: number;
		finished: boolean;
	};

	const getTileNumber = (event: React.MouseEvent<HTMLDivElement>): number => {
		return Number(event.currentTarget.dataset.number);
	};

	const touchRef = React.useRef<Touch | undefined>(undefined);

	const onPointerDown = (event: React.MouseEvent<HTMLDivElement>) => {
		const tileNumber = getTileNumber(event);
		if (touchRef.current != null) {
			clearTimeout(touchRef.current.timeoutId);
			touchRef.current = undefined;
		}
		const complete = function (this: Touch) {
			setGrid((grid) => {
				const newGrid = toggleNumber(grid, this.number, 0x2);
				saveGrid(newGrid);
				return newGrid;
			});
			this.finished = true;
		};
		const touch: Touch = {
			number: tileNumber,
			timeoutId: 0,
			finished: false,
		};
		touch.timeoutId = window.setTimeout(complete.bind(touch), 500);
		touchRef.current = touch;
	};

	const onPointerUp = (event: React.MouseEvent<HTMLDivElement>) => {
		const tileNumber = getTileNumber(event);
		const touch = touchRef.current;
		if (touch != null) {
			clearTimeout(touch.timeoutId);
			if (touch.number === tileNumber && !touch.finished) {
				setGrid((grid) => {
					const newGrid = toggleNumber(grid, tileNumber, 0x1);
					saveGrid(newGrid);
					return newGrid;
				});
			}
			touchRef.current = undefined;
		}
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
						onPointerDown={onPointerDown}
						onPointerUp={onPointerUp}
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
