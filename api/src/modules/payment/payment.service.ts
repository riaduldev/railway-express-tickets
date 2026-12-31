import { paymentCollection } from "./payment.model";

const loadAllPayment = async() => {
    const cursor = paymentCollection.find();
    const result = await cursor.toArray();
    return result;

}

export default { loadAllPayment };