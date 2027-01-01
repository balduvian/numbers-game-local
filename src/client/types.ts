export type Tile = {
	timestamp: number | undefined;
	isMarked: boolean;
	isFound: boolean;
	imageKey: string | undefined;
};

export type Grid = Tile[];

export type Game = {
	startTimestamp: number | undefined;
	endTimestamp: number | undefined;
	grid: Grid;
};
