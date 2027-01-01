
import { Train, trainCollection } from "./train.model.js";


const loadAllTrains = async ():Promise<Train[]> => {
    const cursor = trainCollection.find();

    return await cursor.toArray();
}

export default {
    loadAllTrains
}


