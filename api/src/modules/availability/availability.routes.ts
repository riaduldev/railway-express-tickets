import express, { type Request, type Response } from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('server in running and comming rail world!');
});

availabilityRouter.get('/events', (req: Request, res: Response) => {
  res.send({message: 'hello world'});
})