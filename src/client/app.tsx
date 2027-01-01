import * as React from 'react';
import './app.css';
import { clsx } from 'clsx';
import * as database from './database.js';
import { Grid, Tile, Game } from './types.js';

database.get();

const produceToggleMarkTile = (grid: Grid, number: number): Grid => {
	const newGrid = [...grid];
	const newTile = { ...newGrid[number] };
	newTile.isMarked = !newTile.isMarked;
	newGrid[number] = newTile;
	return newGrid;
};

const produceUnfindTile = (grid: Grid, number: number): Grid => {
	const newGrid = [...grid];
	newGrid[number] = {
		...newGrid[number],
		imageKey: undefined,
		isFound: false,
		timestamp: undefined,
	};
	return newGrid;
};

const produceFindTile = (
	grid: Grid,
	number: number,
	imageKey: string,
): Grid => {
	const newGrid = [...grid];
	newGrid[number] = {
		...newGrid[number],
		imageKey,
		isFound: true,
		timestamp: Date.now(),
	};
	return newGrid;
};

const getTileNumber = (event: React.PointerEvent<HTMLDivElement>): number => {
	return Number(event.currentTarget.dataset.number);
};

const useImageUrl = (imageKey: string | undefined): string | undefined => {
	const [blob, setBlob] = React.useState<Blob | undefined>(undefined);
	const [imageUrl, setImageUrl] = React.useState<string | undefined>(
		undefined,
	);

	React.useEffect(() => {
		if (imageKey == null) return setBlob(undefined);
		database
			.get()
			.then((db) => database.getImage(db, imageKey))
			.then((blob) => setBlob(blob));
	}, [imageKey]);

	React.useEffect(() => {
		if (blob == null) return;
		const imageUrl = URL.createObjectURL(blob);
		setImageUrl(imageUrl);
		return () => {
			setImageUrl(undefined);
			URL.revokeObjectURL(imageUrl);
		};
	}, [blob]);

	return imageUrl;
};

export const App = () => {
	const [game, setGame] = React.useState<Game>(database.loadGame);
	const [focusNumber, setFocusNumber] = React.useState<number | undefined>(
		undefined,
	);

	const onClear = async () => {
		const newGame = database.createNewGame();
		setGame(newGame);
		database.saveGame(newGame);
		database.clearImages(await database.get());
	};

	const focusTile = focusNumber == null ? undefined : game.grid[focusNumber];

	const onSnap = () => {
		if (focusNumber == null || focusTile == null) return;
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.capture = 'environment';
		input.onchange = async () => {
			const file = input.files?.item(0);
			if (file == null) return;
			const imageKey = database.createImageKey();
			await database.saveImage(await database.get(), imageKey, file);
			setGame((game) => {
				const newGame = {
					...game,
					grid: produceFindTile(game.grid, focusNumber, imageKey),
				};
				database.saveGame(newGame);
				return newGame;
			});
		};
		input.click();
	};

	const onDiscard = () => {
		if (focusNumber == null || focusTile == null) return;
		setGame((game) => {
			const newGame = {
				...game,
				grid: produceUnfindTile(game.grid, focusNumber),
			};
			const { imageKey } = focusTile;
			if (imageKey != null) {
				database.get().then((db) => database.deleteImage(db, imageKey));
			}
			database.saveGame(newGame);
			return newGame;
		});
	};

	const onBlur = (event: React.PointerEvent<HTMLDivElement>) => {
		if (event.target !== event.currentTarget) return;
		setFocusNumber(undefined);
	};

	const onFocus = (event: React.PointerEvent<HTMLDivElement>) => {
		setFocusNumber(getTileNumber(event));
	};

	const imageUrl = useImageUrl(focusTile?.imageKey);

	return (
		<div className="layout">
			<div className="numbers-grid">
				{game.grid.map((tile, number) => (
					<Tile
						number={number}
						tile={tile}
						setGame={setGame}
						onFocus={onFocus}
						key={number}
					/>
				))}
			</div>
			<div className="bottom-bar">
				<div className="tile fixed" onClick={onClear}>
					<span>Clear</span>
				</div>
			</div>
			{focusTile != null && (
				<div onPointerUp={onBlur} className="overlay">
					<div className="modal">
						<span>{focusNumber}</span>
						{imageUrl == null ? <div /> : <img src={imageUrl} />}
						<div
							className="tile fixed"
							onClick={focusTile.isFound ? onDiscard : onSnap}
						>
							<span>
								{focusTile.isFound ? 'Discard' : 'Snap'}
							</span>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

const Tile = ({
	tile,
	number,
	setGame,
	onFocus,
}: {
	tile: Tile;
	number: number;
	setGame: React.Dispatch<React.SetStateAction<Game>>;
	onFocus: (event: React.PointerEvent<HTMLDivElement>) => void;
}) => {
	const onPress = (event: React.PointerEvent<HTMLDivElement>) => {
		onFocus(event);
	};

	const onLongPress = () => {
		setGame((game) => {
			const newGame = {
				...game,
				grid: produceToggleMarkTile(game.grid, number),
			};
			database.saveGame(newGame);
			return newGame;
		});
	};

	const { onPointerDown, onPointerUp } = useLongPress({
		onPress,
		onLongPress,
	});

	const imageUrl = useImageUrl(tile.imageKey);

	return (
		<div
			className={clsx(
				'tile',
				'scaled',
				tile.isFound && 'found',
				tile.isMarked && 'alt',
			)}
			onPointerDown={onPointerDown}
			onPointerUp={onPointerUp}
			data-number={number}
			style={{
				backgroundImage:
					imageUrl == null ? undefined : `url(${imageUrl})`,
			}}
		>
			<span>{number}</span>
		</div>
	);
};

type Touch = {
	timeoutId: number;
	finished: boolean;
};

const useLongPress = ({
	onPress,
	onLongPress,
}: {
	onPress: (event: React.PointerEvent<HTMLDivElement>) => void;
	onLongPress: (event: React.PointerEvent<HTMLDivElement>) => void;
}): {
	onPointerDown: React.PointerEventHandler;
	onPointerUp: React.PointerEventHandler;
} => {
	const touchRef = React.useRef<Touch | undefined>(undefined);

	const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
		if (touchRef.current != null) {
			clearTimeout(touchRef.current.timeoutId);
			touchRef.current = undefined;
		}
		const complete = function (this: Touch) {
			onLongPress(event);
			this.finished = true;
		};
		const touch: Touch = {
			timeoutId: 0,
			finished: false,
		};
		touch.timeoutId = window.setTimeout(complete.bind(touch), 500);
		touchRef.current = touch;
	};

	const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
		const touch = touchRef.current;
		if (touch != null) {
			clearTimeout(touch.timeoutId);
			if (!touch.finished) {
				onPress(event);
			}
			touchRef.current = undefined;
		}
	};

	return { onPointerDown, onPointerUp };
};
