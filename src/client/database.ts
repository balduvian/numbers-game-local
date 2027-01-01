import { Grid, Tile, Game } from './types.js';

export const DATABASE_NAME = 'numbers_game_db';
export const IMAGE_STORE_NAME = 'images';
export const GAME_ITEM = 'numbers_game';

let database: IDBDatabase | undefined;

export const createNewGrid = (): Grid =>
	Array.from(new Array(100), () => ({
		imageKey: undefined,
		isFound: false,
		isMarked: false,
		timestamp: undefined,
	}));

export const createNewGame = (): Game => ({
	startTimestamp: undefined,
	endTimestamp: undefined,
	grid: createNewGrid(),
});

export const loadGame = (): Game => {
	let game: Game = createNewGame();
	const rawLoadedGrid = localStorage.getItem(GAME_ITEM);
	if (rawLoadedGrid != null) {
		try {
			const loadedGame = JSON.parse(rawLoadedGrid) as Game;
			game.startTimestamp = loadedGame.startTimestamp;
			game.endTimestamp = loadedGame.endTimestamp;
			for (let i = 0; i < 100; ++i) {
				game.grid[i] = loadedGame.grid[i];
			}
		} catch (ex) {
			console.error('Failed to load localstorage', ex);
		}
	}
	return game;
};

export const saveGame = (game: Game) => {
	localStorage.setItem(GAME_ITEM, JSON.stringify(game));
};

export const get = (): Promise<IDBDatabase> => {
	if (database != null) return Promise.resolve(database);

	const { promise, resolve, reject } = Promise.withResolvers<IDBDatabase>();

	const openRequest = indexedDB.open(DATABASE_NAME, 1);

	openRequest.onupgradeneeded = (event) => {
		if (event.oldVersion === 0) {
			openRequest.result.createObjectStore(IMAGE_STORE_NAME);
		}
	};

	openRequest.onerror = () => {
		reject(openRequest.error);
	};

	openRequest.onsuccess = () => {
		database = openRequest.result;
		resolve(database);
	};

	return promise;
};

export const createImageKey = (): string => {
	return crypto
		.getRandomValues(new Uint8Array(12))
		.toBase64({ alphabet: 'base64url' });
};

const promiseWrap = <T>(request: IDBRequest<T>): Promise<T> => {
	const { promise, resolve, reject } = Promise.withResolvers<T>();
	request.onsuccess = () => resolve(request.result);
	request.onerror = () => reject(request.error);
	return promise;
};

export const saveImage = async (
	database: IDBDatabase,
	key: string,
	data: Blob,
): Promise<void> => {
	const store = database
		.transaction(IMAGE_STORE_NAME, 'readwrite')
		.objectStore(IMAGE_STORE_NAME);

	await promiseWrap(store.put(data, key));
};

export const getImage = (database: IDBDatabase, key: string): Promise<Blob> => {
	const store = database
		.transaction(IMAGE_STORE_NAME, 'readonly')
		.objectStore(IMAGE_STORE_NAME);

	return promiseWrap(store.get(key));
};

export const deleteImage = (
	database: IDBDatabase,
	key: string,
): Promise<void> => {
	const store = database
		.transaction(IMAGE_STORE_NAME, 'readwrite')
		.objectStore(IMAGE_STORE_NAME);

	return promiseWrap(store.delete(key));
};

export const clearImages = (database: IDBDatabase) => {
	const store = database
		.transaction(IMAGE_STORE_NAME, 'readwrite')
		.objectStore(IMAGE_STORE_NAME);

	return promiseWrap(store.clear());
};
