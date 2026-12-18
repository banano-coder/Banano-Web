import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { FetchData } from '@/services/fetch';
import { API_ENDPOINTS } from '@/services/api';
import type { Product, ProductImage, Variant } from '@/types';
import { Loader2, Upload, Star, RefreshCw, Trash, AlertTriangle, X, Link as LinkIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ProductImagesTabProps {
    product: Product;
}

export const ProductImagesTab: React.FC<ProductImagesTabProps> = ({ product }) => {
    const [images, setImages] = useState<ProductImage[]>([]);
    const [variants, setVariants] = useState<Variant[]>([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedVariantId, setSelectedVariantId] = useState<string>("all");
    const [error, setError] = useState<string | null>(null);

    // "all" = show all images (gallery view)
    // "generic" = show images with id_variante_producto === null
    // "123" = show images for variant 123

    // For Upload: 
    // If viewing "all", we default to "generic" or ask? 
    // Let's add a robust selector for upload.

    const [uploadVariantId, setUploadVariantId] = useState<string>("generic");
    const [imageUrlInput, setImageUrlInput] = useState<string>("");
    const [imageToDelete, setImageToDelete] = useState<number | null>(null);

    const fetchRes = async () => {
        if (!product?.id_producto) return;
        setLoading(true);
        try {
            // Fetch Images
            const imgRes = await FetchData<any>(API_ENDPOINTS.PRODUCTS.IMAGES(product.id_producto));
            setImages(imgRes.data || []);

            // Fetch Variants for filter
            const varRes = await FetchData<any>(API_ENDPOINTS.PRODUCTS.VARIANTS(product.id_producto));
            setVariants(varRes.data || []);
        } catch (error) {
            console.error("Error fetching data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRes();
    }, [product]);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        setUploading(true);
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append('image', file);

        // Associate with variant if selected
        if (uploadVariantId && uploadVariantId !== "generic") {
            formData.append('id_variante_producto', uploadVariantId);
        }

        try {
            setError(null);
            await FetchData(
                API_ENDPOINTS.PRODUCTS.IMAGES(product.id_producto),
                'POST',
                { body: formData }
            );
            fetchRes();
        } catch (err: any) {
            console.error("Error uploading image", err);
            setError(err.message || "Error al subir imagen");
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    const handleAddByUrl = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedUrl = imageUrlInput.trim();
        if (!trimmedUrl) return;

        setUploading(true);
        try {
            setError(null);
            const payload: Record<string, any> = { url: trimmedUrl };
            if (uploadVariantId && uploadVariantId !== "generic") {
                payload.id_variante_producto = parseInt(uploadVariantId, 10);
            }
            await FetchData(
                API_ENDPOINTS.PRODUCTS.IMAGES(product.id_producto),
                'POST',
                { body: payload }
            );
            setImageUrlInput("");
            fetchRes();
        } catch (err: any) {
            console.error("Error registering image URL", err);
            setError(err.message || "Error al registrar la URL de imagen");
        } finally {
            setUploading(false);
        }
    };

    const confirmDelete = async () => {
        if (!imageToDelete) return;
        try {
            setError(null);
            await FetchData(API_ENDPOINTS.IMAGES.ITEM(product.id_producto, imageToDelete), 'DELETE');
            fetchRes();
        } catch (err: any) {
            console.error("Error deleting image", err);
            setError(err.message || "No se pudo eliminar la imagen.");
        } finally {
            setImageToDelete(null);
        }
    };

    const handleSetPrincipal = async (imgId: number) => {
        try {
            await FetchData(
                `${API_ENDPOINTS.IMAGES.ITEM(product.id_producto, imgId)}?principal=true`,
                'PATCH'
            );
            fetchRes();
        } catch (error) {
            console.error("Error setting principal image", error);
        }
    };

    // Filter logic
    const filteredImages = images.filter(img => {
        if (selectedVariantId === "all") return true;
        if (selectedVariantId === "generic") return img.id_variante_producto == null;
        return img.id_variante_producto?.toString() === selectedVariantId;
    });

    const getVariantName = (vId: number | null) => {
        if (!vId) return "General";
        const v = variants.find(x => x.id_variante_producto === vId);
        return v ? `${v.sku}` : "Desconocido";
    };

    const getImageUrl = (url: string) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;
        return url;
    };

    return (
        <div className="space-y-6 pt-4">
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-3.5 rounded-xl flex justify-between items-center animate-in fade-in duration-300">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4.5 w-4.5 animate-pulse flex-shrink-0" />
                        <span className="text-xs font-semibold">{error}</span>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setError(null)} className="h-6 w-6 text-red-500 hover:bg-red-500/10 flex-shrink-0">
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            )}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center gap-2 w-full lg:w-auto">
                    <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
                        <SelectTrigger className="w-full lg:w-[180px]">
                            <SelectValue placeholder="Filtrar por..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todas las Imágenes</SelectItem>
                            <SelectItem value="generic">Generales (Producto)</SelectItem>
                            {variants.map(v => (
                                <SelectItem key={v.id_variante_producto} value={v.id_variante_producto.toString()}>
                                    Var: {v.sku}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" onClick={fetchRes}>
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2 bg-muted/50 p-2 rounded-lg w-full lg:w-auto">
                    <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                        <span className="text-xs font-medium whitespace-nowrap">Subir a:</span>
                        <Select value={uploadVariantId} onValueChange={setUploadVariantId}>
                            <SelectTrigger className="w-full h-8 text-xs bg-background/50 border-white/5">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="generic">General</SelectItem>
                                {variants.map(v => (
                                    <SelectItem key={v.id_variante_producto} value={v.id_variante_producto.toString()}>
                                        {v.sku}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="relative flex-shrink-0">
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            id="image-upload"
                            onChange={handleUpload}
                            disabled={uploading}
                        />
                        <label htmlFor="image-upload">
                            <Button variant="default" size="sm" asChild disabled={uploading} className="cursor-pointer h-8">
                                <span>
                                    {uploading ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <Upload className="mr-2 h-3 w-3" />}
                                    Subir
                                </span>
                            </Button>
                        </label>
                    </div>
                </div>
            </div>

            <form onSubmit={handleAddByUrl} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-muted/30 p-2 rounded-lg">
                <div className="relative flex-1">
                    <LinkIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="O pega la URL de Cloudflare R2 (https://pub-a35af1c0dd6b4c369f3bc2afa6bce39e.r2.dev/...)"
                        disabled={uploading}
                        className="h-8 pl-8 text-xs bg-background/50"
                    />
                </div>
                <Button type="submit" variant="secondary" size="sm" disabled={uploading || !imageUrlInput.trim()} className="h-8 whitespace-nowrap">
                    {uploading ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <LinkIcon className="mr-2 h-3 w-3" />}
                    Agregar URL
                </Button>
            </form>

            {loading ? (
                <div className="text-center py-10 text-muted-foreground">Cargando galería...</div>
            ) : filteredImages.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed rounded-lg text-muted-foreground bg-muted/20">
                    No hay imágenes para esta vista.
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {filteredImages.map(img => (
                        <Card key={img.id_imagen_producto} className="relative group overflow-hidden border-2 transition-all hover:border-primary/50">
                            {img.es_principal && (
                                <div className="absolute top-2 left-2 z-10 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-md shadow-sm flex items-center">
                                    <Star className="w-3 h-3 mr-1 fill-current" /> Principal
                                </div>
                            )}
                            <div className="absolute top-2 right-2 z-10 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm">
                                {getVariantName(img.id_variante_producto ?? null)}
                            </div>

                            <div className="aspect-square bg-muted">
                                <img src={getImageUrl(img.url)} alt="Product" className="w-full h-full object-cover" />
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                    variant="ghost" size="icon" className="h-8 w-8 text-white hover:text-red-400 hover:bg-transparent"
                                    onClick={() => setImageToDelete(img.id_imagen_producto)}
                                >
                                    <Trash className="h-4 w-4" />
                                </Button>
                                {!img.es_principal && (
                                    <Button
                                        variant="ghost" className="h-6 text-white hover:text-yellow-400 hover:bg-transparent text-xs px-2"
                                        onClick={() => handleSetPrincipal(img.id_imagen_producto)}
                                    >
                                        Principal
                                    </Button>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <AlertDialog open={!!imageToDelete} onOpenChange={(open) => !open && setImageToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción eliminará la imagen de forma permanente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-red-500 hover:bg-red-600">
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
