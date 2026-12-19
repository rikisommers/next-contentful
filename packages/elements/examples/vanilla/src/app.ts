/**
 * The app page: the live chat's layout (#172) with mock data. The chat sits in the app's one
 * sidebar, switching with the token editor; the page beside it is a canvas, opening with an About
 * page as tiles, which an answer replaces. On a phone Ask opens the chat as a screen of its own.
 */
import { AppDemo } from '../../../stories/mock/app-demo';

new AppDemo(document.querySelector<HTMLElement>('#app-demo')!);
