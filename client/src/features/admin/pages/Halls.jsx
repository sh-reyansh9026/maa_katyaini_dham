import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminHallsApi, adminUploadsApi } from "../api";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Skeleton from "../../../components/ui/Skeleton";
import Modal from "../../../components/ui/Modal";
import Input from "../../../components/ui/Input";
import Alert from "../../../components/ui/Alert";

const AdminHalls = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingHall, setEditingHall] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    type: "Katha Hall",
    capacity: "",
    totalUnits: "1",
    priceFullDay: "",
    priceMorning: "",
    priceEvening: "",
    amenities: "",
    isActive: true,
  });
  const [formError, setFormError] = useState("");
  const [uploadedImages, setUploadedImages] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  const queryClient = useQueryClient();

  const { data: hallsData, isLoading } = useQuery({
    queryKey: ["adminHalls"],
    queryFn: () => adminHallsApi.getAll(),
  });

  const deleteHallMutation = useMutation({
    mutationFn: (id) => adminHallsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminHalls"]);
    },
    onError: (error) => {
      alert(error.message || "Failed to delete hall");
    },
  });

  const createHallMutation = useMutation({
    mutationFn: (data) => adminHallsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminHalls"]);
      setIsAddModalOpen(false);
      setFormData({
        name: "",
        description: "",
        type: "Katha Hall",
        capacity: "",
        totalUnits: "1",
        priceFullDay: "",
        priceMorning: "",
        priceEvening: "",
        amenities: "",
        isActive: true,
      });
      setUploadedImages([]);
      setFormError("");
    },
    onError: (error) => {
      setFormError(error.message || "Failed to create hall");
    },
  });

  const updateHallMutation = useMutation({
    mutationFn: ({ id, data }) => adminHallsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminHalls"]);
      setIsEditModalOpen(false);
      setEditingHall(null);
      setFormData({
        name: "",
        description: "",
        type: "Katha Hall",
        capacity: "",
        totalUnits: "1",
        priceFullDay: "",
        priceMorning: "",
        priceEvening: "",
        amenities: "",
        isActive: true,
      });
      setUploadedImages([]);
      setFormError("");
    },
    onError: (error) => {
      setFormError(error.message || "Failed to update hall");
    },
  });

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? e.target.checked : value,
    });
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setFormError("Each image must be less than 5MB");
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    setFormError("");
    try {
      const newImages = [];
      for (const file of files) {
        const uploadData = new FormData();
        uploadData.append("image", file);
        uploadData.append("folder", "halls");
        const result = await adminUploadsApi.uploadImageFormData(uploadData);
        if (!result?.data?.publicId || !result?.data?.url) {
          throw new Error("Invalid image upload response");
        }
        newImages.push({
          publicId: result.data.publicId,
          url: result.data.url,
        });
      }
      setUploadedImages((current) => [...current, ...newImages]);
    } catch (error) {
      setFormError(error.message || "Failed to upload hall image");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (publicId) => {
    setUploadedImages((current) =>
      current.filter((image) => image.publicId !== publicId),
    );
  };

  const handleEdit = (hall) => {
    setEditingHall(hall);
    setFormData({
      name: hall.name,
      description: hall.description,
      type: "Katha Hall",
      capacity: hall.capacity,
      totalUnits: hall.totalUnits || 1,
      priceFullDay: hall.priceFullDay,
      priceMorning: hall.priceMorning,
      priceEvening: hall.priceEvening,
      amenities: hall.amenities.join(", "),
      isActive: hall.isActive,
    });
    setUploadedImages(hall.images || []);
    setIsEditModalOpen(true);
    setFormError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    // Validate required fields
    if (
      !formData.name ||
      !formData.description ||
      !formData.type ||
      !formData.capacity ||
      !formData.totalUnits ||
      !formData.priceFullDay ||
      !formData.priceMorning ||
      !formData.priceEvening
    ) {
      setFormError("Please fill in all required fields");
      return;
    }
    if (uploadedImages.length === 0) {
      setFormError("Please upload at least one hall image");
      return;
    }

    // Convert amenities string to array
    const amenitiesArray = formData.amenities
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    // Convert numeric fields
    const dataToSubmit = {
      ...formData,
      capacity: parseInt(formData.capacity),
      totalUnits: parseInt(formData.totalUnits),
      priceFullDay: parseFloat(formData.priceFullDay),
      priceMorning: parseFloat(formData.priceMorning),
      priceEvening: parseFloat(formData.priceEvening),
      amenities: amenitiesArray,
      images: uploadedImages,
    };

    createHallMutation.mutate(dataToSubmit);
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    setFormError("");

    // Validate required fields
    if (
      !formData.name ||
      !formData.description ||
      !formData.type ||
      !formData.capacity ||
      !formData.totalUnits ||
      !formData.priceFullDay ||
      !formData.priceMorning ||
      !formData.priceEvening
    ) {
      setFormError("Please fill in all required fields");
      return;
    }
    if (uploadedImages.length === 0) {
      setFormError("Please upload at least one hall image");
      return;
    }

    // Convert amenities string to array
    const amenitiesArray = formData.amenities
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    // Convert numeric fields
    const dataToSubmit = {
      ...formData,
      capacity: parseInt(formData.capacity),
      totalUnits: parseInt(formData.totalUnits),
      priceFullDay: parseFloat(formData.priceFullDay),
      priceMorning: parseFloat(formData.priceMorning),
      priceEvening: parseFloat(formData.priceEvening),
      amenities: amenitiesArray,
      images: uploadedImages,
    };

    updateHallMutation.mutate({
      id: editingHall._id,
      data: dataToSubmit,
    });
  };

  return (
    <>
      <Helmet>
        <title>Admin Katha Halls - Maa Katyaini Dham</title>
      </Helmet>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl font-bold text-text">
            Katha Hall Management
          </h1>
          <Button onClick={() => setIsAddModalOpen(true)}>
            Add Katha Hall
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <Card.Body>
                  <Skeleton variant="card" />
                </Card.Body>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <Card.Body>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Name
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Type
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Capacity
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Price
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Status
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-text">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {hallsData?.data?.halls?.map((hall) => (
                      <tr key={hall._id} className="border-b border-border">
                        <td className="py-3 px-4 text-sm text-text">
                          {hall.name}
                        </td>
                        <td className="py-3 px-4 text-sm text-text">
                          {hall.type}
                        </td>
                        <td className="py-3 px-4 text-sm text-text">
                          {hall.capacity}
                        </td>
                        <td className="py-3 px-4 text-sm text-text">
                          ₹{hall.priceFullDay}
                        </td>
                        <td className="py-3 px-4 text-sm text-text">
                          {hall.isActive ? "Active" : "Inactive"}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleEdit(hall)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Are you sure you want to delete this Katha Hall?",
                                  )
                                ) {
                                  deleteHallMutation.mutate(hall._id);
                                }
                              }}
                              disabled={deleteHallMutation.isPending}
                            >
                              {deleteHallMutation.isPending
                                ? "Deleting..."
                                : "Delete"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card.Body>
          </Card>
        )}
      </div>

      {/* Add Hall Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Katha Hall"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}

          <Input
            label="Katha Hall Name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            placeholder="e.g., Grand Hall"
          />

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-surface text-text"
              placeholder="Katha Hall description..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Hall Type
            </label>
            <input
              type="text"
              value="Katha Hall"
              readOnly
              className="w-full px-3 py-2 border border-border rounded-lg bg-surface-alt text-text"
            />
          </div>

          <Input
            label="Capacity (Guests)"
            name="capacity"
            type="number"
            min="1"
            value={formData.capacity}
            onChange={handleInputChange}
            required
            placeholder="e.g., 200"
          />

          <Input
            label="Total Hall Units"
            name="totalUnits"
            type="number"
            min="1"
            value={formData.totalUnits}
            onChange={handleInputChange}
            required
            placeholder="e.g., 1"
          />

          <Input
            label="Full Day Price (₹)"
            name="priceFullDay"
            type="number"
            min="0"
            value={formData.priceFullDay}
            onChange={handleInputChange}
            required
            placeholder="e.g., 25000"
          />

          <Input
            label="Morning Slot Price (₹)"
            name="priceMorning"
            type="number"
            min="0"
            value={formData.priceMorning}
            onChange={handleInputChange}
            required
            placeholder="e.g., 10000"
          />

          <Input
            label="Evening Slot Price (₹)"
            name="priceEvening"
            type="number"
            min="0"
            value={formData.priceEvening}
            onChange={handleInputChange}
            required
            placeholder="e.g., 15000"
          />

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Amenities (comma-separated)
            </label>
            <input
              name="amenities"
              type="text"
              value={formData.amenities}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-surface text-text"
              placeholder="e.g., WiFi, AC, Stage, Sound System"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Hall Images * ({uploadedImages.length} uploaded)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageUpload}
              disabled={isUploading}
              className="w-full text-sm text-text file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary file:text-primary-fg file:cursor-pointer disabled:opacity-50"
            />
            <p className="text-xs text-muted mt-2">
              Upload at least one image. Maximum 5MB per image.
            </p>
            {isUploading && (
              <p className="text-sm text-primary mt-2">Uploading images...</p>
            )}
            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {uploadedImages.map((image) => (
                  <div key={image.publicId} className="relative">
                    <img
                      src={image.url}
                      alt="Katha Hall preview"
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(image.publicId)}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      aria-label="Remove hall image"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              name="isActive"
              id="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
            />
            <label htmlFor="isActive" className="ml-2 text-sm text-text">
              Active (visible to users)
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary text-primary-fg rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={createHallMutation.isPending || isUploading}
            >
              {createHallMutation.isPending
                ? "Creating..."
                : "Create Katha Hall"}
            </button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddModalOpen(false)}
              disabled={createHallMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Hall Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Katha Hall"
        size="lg"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}

          <Input
            label="Katha Hall Name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            placeholder="e.g., Grand Hall"
          />

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-surface text-text"
              placeholder="Katha Hall description..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Hall Type
            </label>
            <input
              type="text"
              value="Katha Hall"
              readOnly
              className="w-full px-3 py-2 border border-border rounded-lg bg-surface-alt text-text"
            />
          </div>

          <Input
            label="Capacity (Guests)"
            name="capacity"
            type="number"
            min="1"
            value={formData.capacity}
            onChange={handleInputChange}
            required
            placeholder="e.g., 200"
          />

          <Input
            label="Total Hall Units"
            name="totalUnits"
            type="number"
            min="1"
            value={formData.totalUnits}
            onChange={handleInputChange}
            required
            placeholder="e.g., 1"
          />

          <Input
            label="Full Day Price (₹)"
            name="priceFullDay"
            type="number"
            min="0"
            value={formData.priceFullDay}
            onChange={handleInputChange}
            required
            placeholder="e.g., 25000"
          />

          <Input
            label="Morning Slot Price (₹)"
            name="priceMorning"
            type="number"
            min="0"
            value={formData.priceMorning}
            onChange={handleInputChange}
            required
            placeholder="e.g., 10000"
          />

          <Input
            label="Evening Slot Price (₹)"
            name="priceEvening"
            type="number"
            min="0"
            value={formData.priceEvening}
            onChange={handleInputChange}
            required
            placeholder="e.g., 15000"
          />

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Amenities (comma-separated)
            </label>
            <input
              name="amenities"
              type="text"
              value={formData.amenities}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-surface text-text"
              placeholder="e.g., WiFi, AC, Stage, Sound System"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Hall Images * ({uploadedImages.length} uploaded)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageUpload}
              disabled={isUploading}
              className="w-full text-sm text-text file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary file:text-primary-fg file:cursor-pointer disabled:opacity-50"
            />
            <p className="text-xs text-muted mt-2">
              Upload at least one image. Maximum 5MB per image.
            </p>
            {isUploading && (
              <p className="text-sm text-primary mt-2">Uploading images...</p>
            )}
            {uploadedImages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {uploadedImages.map((image) => (
                  <div key={image.publicId} className="relative">
                    <img
                      src={image.url}
                      alt="Katha Hall preview"
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(image.publicId)}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      aria-label="Remove hall image"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              name="isActive"
              id="editIsActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
            />
            <label htmlFor="editIsActive" className="ml-2 text-sm text-text">
              Active (visible to users)
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary text-primary-fg rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={updateHallMutation.isPending || isUploading}
            >
              {updateHallMutation.isPending
                ? "Updating..."
                : "Update Katha Hall"}
            </button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsEditModalOpen(false)}
              disabled={updateHallMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default AdminHalls;
