.PHONY: install run build test lint format reset clear validate

install:
	npm.cmd install

run:
	npm.cmd run dev

build:
	npm.cmd run build

test:
	npm.cmd run test

lint:
	npm.cmd run lint

format:
	npm.cmd run format

reset:
	node scripts/clean.mjs reset
	npm.cmd install

clear:
	node scripts/clean.mjs clear

validate:
	npm.cmd run lint
	npm.cmd run type-check
