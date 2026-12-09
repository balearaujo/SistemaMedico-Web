import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "../conf/sequelize.connection";

const sequelize = sequelizeConnection.getSequelize();

export type AppointmentStatus = "pendiente" | "confirmada" | "cancelada";

export interface MedicalAppointmentInstance extends Model {
  id_med_app: number;
  id_patient: number;
  date_app: string;
  hour_app: string;
  confirm_contact: string;
  status_app: AppointmentStatus;
  created_at?: Date;
}

export const MedicalAppointment = sequelize.define<MedicalAppointmentInstance>(
  "MedicalAppointment",
  {
    id_med_app: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_patient: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    date_app: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    hour_app: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    confirm_contact: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    status_app: {
      type: DataTypes.ENUM("pendiente", "confirmada", "cancelada"),
      allowNull: false,
      defaultValue: "pendiente",
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "medical_appointments",
    timestamps: false,
  }
);

export default MedicalAppointment;